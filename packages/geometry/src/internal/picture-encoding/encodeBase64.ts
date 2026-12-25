import { BASE64_ALPHABET as ALPHABET } from "./BASE64_ALPHABET";

/** ASCII byte codes for the 64-symbol RFC 4648 alphabet. */
const CODES: Uint8Array = Uint8Array.from(
  { length: 64 },
  (_: unknown, index: number): number => ALPHABET.charCodeAt(index),
);
const EQUALS: number = 61;
/** Groups of 3 input bytes (4 output chars) encoded per String.fromCharCode chunk (24 KB). */
const CHUNK_GROUPS: number = 6144;
const CHUNK_BYTES: number = CHUNK_GROUPS * 3;
const CHUNK_CHARS: number = CHUNK_GROUPS * 4;

/**
 * Padded base64 of bytes (RFC 4648 section 4), without `Buffer` or `btoa`.
 */
export function encodeBase64(bytes: Uint8Array): string {
  const length: number = bytes.length;
  if (length === 0) return "";
  const fullEnd: number = length - (length % 3);
  const totalChars: number = ((length + 2) / 3 | 0) * 4;
  const buf: Uint8Array = new Uint8Array(
    totalChars < CHUNK_CHARS ? totalChars : CHUNK_CHARS,
  );
  const chunks: string[] = [];
  let i: number = 0;
  while (i < fullEnd) {
    const limit: number = i + CHUNK_BYTES < fullEnd ? i + CHUNK_BYTES : fullEnd;
    let out: number = 0;
    for (; i < limit; i += 3) {
      const n: number =
        (bytes[i]! << 16) | (bytes[i + 1]! << 8) | bytes[i + 2]!;
      buf[out++] = CODES[n >>> 18]!;
      buf[out++] = CODES[(n >>> 12) & 63]!;
      buf[out++] = CODES[(n >>> 6) & 63]!;
      buf[out++] = CODES[n & 63]!;
    }
    if (i === fullEnd && fullEnd < length && out + 4 <= buf.length) {
      out = appendTail(bytes, fullEnd, length, buf, out);
      i = length;
    }
    const slice: Uint8Array = out === buf.length ? buf : buf.subarray(0, out);
    chunks.push(String.fromCharCode.apply(null, slice as unknown as number[]));
  }
  if (i < length) {
    const out: number = appendTail(bytes, i, length, buf, 0);
    chunks.push(
      String.fromCharCode.apply(
        null,
        buf.subarray(0, out) as unknown as number[],
      ),
    );
  }
  return chunks.length === 1 ? chunks[0]! : chunks.join("");
}

function appendTail(
  bytes: Uint8Array,
  from: number,
  length: number,
  buf: Uint8Array,
  out: number,
): number {
  const a: number = bytes[from]!;
  const hasB: boolean = from + 1 < length;
  const b: number = hasB ? bytes[from + 1]! : 0;
  const n: number = (a << 16) | (b << 8);
  buf[out++] = CODES[n >>> 18]!;
  buf[out++] = CODES[(n >>> 12) & 63]!;
  buf[out++] = hasB ? CODES[(n >>> 6) & 63]! : EQUALS;
  buf[out++] = EQUALS;
  return out;
}
