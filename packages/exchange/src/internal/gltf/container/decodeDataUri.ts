const BASE64_DECODE: Int8Array = new Int8Array(128).fill(-1);
for (let i: number = 0; i < 26; ++i) {
  BASE64_DECODE[65 + i] = i;
  BASE64_DECODE[97 + i] = 26 + i;
}
for (let i: number = 0; i < 10; ++i) BASE64_DECODE[48 + i] = 52 + i;
BASE64_DECODE[43] = 62;
BASE64_DECODE[47] = 63;

function decodeCanonicalBase64(payload: string): Uint8Array {
  const len: number = payload.length;
  if (len === 0) return new Uint8Array(0);
  if ((len & 3) !== 0) throw new Error("base64 payload is not canonical");
  const pad1: boolean = payload.charCodeAt(len - 1) === 0x3d;
  const pad2: boolean = payload.charCodeAt(len - 2) === 0x3d;
  if (pad2 && !pad1) throw new Error("base64 payload is not canonical");
  const outLen: number = (len >> 2) * 3 - (pad2 ? 2 : pad1 ? 1 : 0);
  const bytes: Uint8Array = new Uint8Array(outLen);
  const limit: number = pad1 ? len - 4 : len;
  let dst: number = 0;
  for (let i: number = 0; i < limit; i += 4) {
    const c0: number = payload.charCodeAt(i);
    const c1: number = payload.charCodeAt(i + 1);
    const c2: number = payload.charCodeAt(i + 2);
    const c3: number = payload.charCodeAt(i + 3);
    if ((c0 | c1 | c2 | c3) >= 128)
      throw new Error("base64 payload is not canonical");
    const v0: number = BASE64_DECODE[c0]!;
    const v1: number = BASE64_DECODE[c1]!;
    const v2: number = BASE64_DECODE[c2]!;
    const v3: number = BASE64_DECODE[c3]!;
    if ((v0 | v1 | v2 | v3) < 0)
      throw new Error("base64 payload is not canonical");
    bytes[dst++] = (v0 << 2) | (v1 >> 4);
    bytes[dst++] = ((v1 & 0x0f) << 4) | (v2 >> 2);
    bytes[dst++] = ((v2 & 0x03) << 6) | v3;
  }
  if (pad1) {
    const c0: number = payload.charCodeAt(limit);
    const c1: number = payload.charCodeAt(limit + 1);
    if ((c0 | c1) >= 128) throw new Error("base64 payload is not canonical");
    const v0: number = BASE64_DECODE[c0]!;
    const v1: number = BASE64_DECODE[c1]!;
    if ((v0 | v1) < 0) throw new Error("base64 payload is not canonical");
    if (pad2) {
      if ((v1 & 0x0f) !== 0)
        throw new Error("base64 payload is not canonical");
      bytes[dst] = (v0 << 2) | (v1 >> 4);
    } else {
      const c2: number = payload.charCodeAt(limit + 2);
      if (c2 >= 128) throw new Error("base64 payload is not canonical");
      const v2: number = BASE64_DECODE[c2]!;
      if (v2 < 0 || (v2 & 0x03) !== 0)
        throw new Error("base64 payload is not canonical");
      bytes[dst++] = (v0 << 2) | (v1 >> 4);
      bytes[dst] = ((v1 & 0x0f) << 4) | (v2 >> 2);
    }
  }
  return bytes;
}

/**
 * Decodes RFC 2397 payload octets.
 *
 * Base64 must use canonical spelling under
 * [RFC 4648 §3.5](https://www.rfc-editor.org/rfc/rfc4648.html#section-3.5).
 * Percent escapes produce literal octets and unescaped Unicode uses UTF-8.
 */
export function decodeDataUri(uri: string, path: string): Uint8Array {
  const comma: number = uri.indexOf(",");
  if (comma < 5) throw new Error(`${path} is not a complete data URI.`);
  const metadata: string = uri.slice(5, comma);
  const payload: string = uri.slice(comma + 1);
  try {
    if (metadata.split(";").includes("base64")) {
      return decodeCanonicalBase64(payload);
    }
    const encoder: TextEncoder = new TextEncoder();
    const chunks: Uint8Array[] = [];
    let literal: number = 0;
    for (let index: number = 0; index < payload.length; ++index) {
      if (payload.charCodeAt(index) !== 0x25) continue;
      const hex: string = payload.slice(index + 1, index + 3);
      if (/^[0-9A-Fa-f]{2}$/u.test(hex) === false)
        throw new Error("percent escape is incomplete");
      chunks.push(
        encoder.encode(payload.slice(literal, index)),
        Uint8Array.of(Number.parseInt(hex, 16)),
      );
      index += 2;
      literal = index + 1;
    }
    chunks.push(encoder.encode(payload.slice(literal)));
    const output: Uint8Array = new Uint8Array(
      chunks.reduce(
        (total: number, chunk: Uint8Array): number => total + chunk.byteLength,
        0,
      ),
    );
    let offset: number = 0;
    for (const chunk of chunks) {
      output.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return output;
  } catch (error) {
    throw new Error(
      `${path} has an invalid data payload: ${(error as Error).message}.`,
    );
  }
}
