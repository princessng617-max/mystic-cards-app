// File: api/generate.js
// Đặt file này trong thư mục 'api' ở gốc dự án của bạn.

export default async function handler(request, response) {
  // Chỉ cho phép phương thức POST
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Lấy nội dung prompt từ request gửi lên từ trang web
    const { prompt } = await request.body;
    if (!prompt) {
      return response.status(400).json({ error: 'Prompt is required' });
    }

    // Lấy API key từ biến môi trường đã lưu trên Vercel
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        // Ghi log lỗi phía server trên Vercel, người dùng không thấy
        console.error('GEMINI_API_KEY is not set in environment variables.');
        return response.status(500).json({ error: 'Server configuration error.' });
    }

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

    const payload = {
        contents: [{ parts: [{ text: prompt }] }],
         systemInstruction: {
            parts: [{ text: "Bạn là một người hướng dẫn tâm linh, diễn giải ý nghĩa của các lá bài. Hãy trả lời bằng tiếng Việt, với giọng văn trang trọng nhưng gần gũi." }]
        },
    };

    // Gọi đến Gemini API từ server của Vercel
    const geminiResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    // Xử lý nếu gọi Gemini bị lỗi
    if (!geminiResponse.ok) {
        const errorText = await geminiResponse.text();
        console.error('Gemini API error:', errorText);
        return response.status(geminiResponse.status).json({ error: 'Failed to get response from Gemini API.', details: errorText });
    }

    const data = await geminiResponse.json();
    const summaryText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    // Trả kết quả về cho trang web
    if (summaryText) {
        return response.status(200).json({ summary: summaryText });
    } else {
        return response.status(500).json({ error: 'Could not extract summary from Gemini response.' });
    }

  } catch (error) {
    console.error('Error in serverless function:', error);
    return response.status(500).json({ error: 'Internal Server Error' });
  }
}
