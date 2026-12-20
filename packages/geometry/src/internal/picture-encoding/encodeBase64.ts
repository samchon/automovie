import { BASE64_ALPHABET as ALPHABET } from "./BASE64_ALPHABET";

/**
 * Padded base64 of bytes (RFC 4648 section 4), without `Buffer` or `btoa`.
 */
export function encodeBase64(bytes: Uint8Array): string {
  const out: string[] = [];
  for (let i: number = 0; i < bytes.length; i += 3) {
    const a: number = bytes[i]!;
    const b: number = i + 1 < bytes.length ? bytes[i + 1]! : 0;
    const c: number = i + 2 < bytes.length ? bytes[i + 2]! : 0;
    const n: number = (a << 16) | (b << 8) | c;
    out.push(
      ALPHABET[(n >>> 18) & 63]! +
        ALPHABET[(n >>> 12) & 63]! +
        (i + 1 < bytes.length ? ALPHABET[(n >>> 6) & 63]! : "=") +
        (i + 2 < bytes.length ? ALPHABET[n & 63]! : "="),
    );
  }
  return out.join("");
}
