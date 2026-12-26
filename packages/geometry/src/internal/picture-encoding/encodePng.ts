import type { IAutoMovieEncodePng } from "@automovie/interface";

import { PNG_SIGNATURE } from "../texture-admission/PNG_SIGNATURE";
import { CRC32_TABLE } from "./CRC32_TABLE";
import { PNG_CHANNEL_COLOUR_TYPES } from "./PNG_CHANNEL_COLOUR_TYPES";
import { encodeBase64 } from "./encodeBase64";
import { writeUint32BigEndian } from "./writeUint32BigEndian";

/** Largest run of bytes before Adler-32 sum `s` could exceed 2^32 - 1 (RFC 1950). */
const ADLER_NMAX: number = 5552;
const ADLER_BASE: number = 65521;

/**
 * Encode raw 8-bit pixels as a PNG file in padded base64: a signature, `IHDR`,
 * one `IDAT` of stored deflate blocks with its Adler-32, and `IEND`, each
 * scanline with filter type 0 (PNG sections 5, 11.2; RFC 1950; RFC 1951
 * section 3.2.4).
 *
 * @reference W3C PNG Second Edition / ISO/IEC 15948 §§5, 11.2, Annex D;
 *   RFC 1950 (zlib / Adler-32); RFC 1951 §3.2.4 (stored deflate blocks);
 *   RFC 4648 §4 (Base64).
 */
export function encodePng(props: IAutoMovieEncodePng.IProps): string {
  const { width, height, channels, pixels } = props;
  if (!Number.isSafeInteger(width) || width < 1 || width > 0x7fffffff)
    throw new Error(`png width must be a positive integer, got ${width}`);
  if (!Number.isSafeInteger(height) || height < 1 || height > 0x7fffffff)
    throw new Error(`png height must be a positive integer, got ${height}`);
  if (![1, 2, 3, 4].includes(channels))
    throw new Error(`png channels must be 1 to 4, got ${channels}`);
  const stride: number = width * channels;
  const expectedBytes: number = stride * height;
  if (!Number.isSafeInteger(expectedBytes))
    throw new Error(`png dimensions exceed representable buffer size`);
  if (pixels.length !== expectedBytes)
    throw new Error(
      `png pixels must hold ${expectedBytes} bytes, got ${pixels.length}`,
    );

  const rowBytes: number = stride + 1;
  const rawLength: number = rowBytes * height;
  const blocks: number = Math.max(1, Math.ceil(rawLength / 65535));
  const zlibLength: number = 2 + rawLength + 5 * blocks + 4;
  // Signature (8) + IHDR (25) + IDAT (12 + zlibLength) + IEND (12).
  const out: Uint8Array = new Uint8Array(57 + zlibLength);

  // PNG signature.
  out.set(PNG_SIGNATURE, 0);

  // IHDR chunk at offset 8 (length 13).
  writeUint32BigEndian(out, 8, 13);
  out[12] = 0x49; // 'I'
  out[13] = 0x48; // 'H'
  out[14] = 0x44; // 'D'
  out[15] = 0x52; // 'R'
  writeUint32BigEndian(out, 16, width);
  writeUint32BigEndian(out, 20, height);
  out[24] = 8;
  out[25] = PNG_CHANNEL_COLOUR_TYPES[channels - 1]!;
  // out[26..28] are already 0 (compression, filter, interlace).
  writeUint32BigEndian(out, 29, crc32Range(out, 12, 29));

  // IDAT chunk header at offset 33.
  writeUint32BigEndian(out, 33, zlibLength);
  out[37] = 0x49; // 'I'
  out[38] = 0x44; // 'D'
  out[39] = 0x41; // 'A'
  out[40] = 0x54; // 'T'
  out[41] = 0x78;
  out[42] = 0x01;

  // Stream filtered scanlines directly into stored deflate blocks and accumulate Adler-32.
  let at: number = 43;
  let row: number = 0;
  let col: number = 0;
  let a: number = 1;
  let s: number = 0;
  for (let b: number = 0; b < blocks; ++b) {
    const blockLen: number = Math.min(65535, rawLength - b * 65535);
    out[at++] = b === blocks - 1 ? 1 : 0;
    out[at++] = blockLen & 0xff;
    out[at++] = blockLen >>> 8;
    out[at++] = ~blockLen & 0xff;
    out[at++] = (~blockLen >>> 8) & 0xff;
    const blockStart: number = at;
    let left: number = blockLen;
    while (left > 0) {
      if (col === 0) {
        out[at++] = 0;
        col = 1;
        --left;
        if (left === 0) break;
      }
      const avail: number = rowBytes - col;
      const take: number = left < avail ? left : avail;
      const src: number = row * stride + (col - 1);
      out.set(pixels.subarray(src, src + take), at);
      at += take;
      col += take;
      left -= take;
      if (col === rowBytes) {
        col = 0;
        ++row;
      }
    }
    let p: number = blockStart;
    while (p < at) {
      const end: number = p + ADLER_NMAX < at ? p + ADLER_NMAX : at;
      const end4: number = end - 3;
      for (; p < end4; p += 4) {
        const b0: number = out[p]!;
        const b1: number = out[p + 1]!;
        const b2: number = out[p + 2]!;
        const b3: number = out[p + 3]!;
        s += 4 * a + 4 * b0 + 3 * b1 + 2 * b2 + b3;
        a += b0 + b1 + b2 + b3;
      }
      for (; p < end; ++p) {
        a += out[p]!;
        s += a;
      }
      a %= ADLER_BASE;
      s %= ADLER_BASE;
    }
  }
  writeUint32BigEndian(out, at, ((s << 16) | a) >>> 0);
  at += 4;
  writeUint32BigEndian(out, at, crc32Range(out, 37, at));
  at += 4;

  // IEND chunk (length 0).
  writeUint32BigEndian(out, at, 0);
  out[at + 4] = 0x49; // 'I'
  out[at + 5] = 0x45; // 'E'
  out[at + 6] = 0x4e; // 'N'
  out[at + 7] = 0x44; // 'D'
  writeUint32BigEndian(out, at + 8, crc32Range(out, at + 4, at + 8));

  return encodeBase64(out);
}

function crc32Range(bytes: Uint8Array, from: number, to: number): number {
  let crc: number = 0xffffffff;
  let i: number = from;
  const end8: number = to - 7;
  for (; i < end8; i += 8) {
    crc =
      (CRC32_TABLE[1792 + ((crc ^ bytes[i]!) & 0xff)]! ^
        CRC32_TABLE[1536 + (((crc >>> 8) ^ bytes[i + 1]!) & 0xff)]! ^
        CRC32_TABLE[1280 + (((crc >>> 16) ^ bytes[i + 2]!) & 0xff)]! ^
        CRC32_TABLE[1024 + (((crc >>> 24) ^ bytes[i + 3]!) & 0xff)]! ^
        CRC32_TABLE[768 + bytes[i + 4]!]! ^
        CRC32_TABLE[512 + bytes[i + 5]!]! ^
        CRC32_TABLE[256 + bytes[i + 6]!]! ^
        CRC32_TABLE[bytes[i + 7]!]!) >>>
      0;
  }
  for (; i < to; ++i)
    crc = CRC32_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
