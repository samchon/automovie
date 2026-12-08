import type { IAutoMovieEncodePng } from "@automovie/interface";

import { PNG_SIGNATURE } from "../texture-admission/PNG_SIGNATURE";
import { PNG_CHANNEL_COLOUR_TYPES } from "./PNG_CHANNEL_COLOUR_TYPES";
import { concatBytes } from "./concatBytes";
import { encodeBase64 } from "./encodeBase64";
import { encodePngChunk } from "./encodePngChunk";
import { writeUint32BigEndian } from "./writeUint32BigEndian";

/**
 * Encode raw 8-bit pixels as a PNG file in padded base64: a signature, `IHDR`,
 * one `IDAT` of stored deflate blocks with its Adler-32, and `IEND`, each
 * scanline with filter type 0 (PNG sections 5, 11.2; RFC 1950; RFC 1951
 * section 3.2.4).
 */
export function encodePng(props: IAutoMovieEncodePng.IProps): string {
  const { width, height, channels, pixels } = props;
  if (width < 1)
    throw new Error(`png width must be a positive integer, got ${width}`);
  if (height < 1)
    throw new Error(`png height must be a positive integer, got ${height}`);
  if (![1, 2, 3, 4].includes(channels))
    throw new Error(`png channels must be 1 to 4, got ${channels}`);
  const stride: number = width * channels;
  if (pixels.length !== stride * height)
    throw new Error(
      `png pixels must hold ${stride * height} bytes, got ${pixels.length}`,
    );

  // filtered scanlines, each led by filter type 0
  const raw: Uint8Array = new Uint8Array((stride + 1) * height);
  for (let y: number = 0; y < height; ++y)
    raw.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);

  // zlib: header, stored blocks, Adler-32
  const blocks: number = Math.max(1, Math.ceil(raw.length / 65535));
  const zlib: Uint8Array = new Uint8Array(2 + raw.length + 5 * blocks + 4);
  zlib[0] = 0x78;
  zlib[1] = 0x01;
  let at: number = 2;
  for (let b: number = 0; b < blocks; ++b) {
    const from: number = b * 65535;
    const length: number = Math.min(65535, raw.length - from);
    zlib[at++] = b === blocks - 1 ? 1 : 0;
    zlib[at++] = length & 0xff;
    zlib[at++] = length >>> 8;
    zlib[at++] = ~length & 0xff;
    zlib[at++] = (~length >>> 8) & 0xff;
    zlib.set(raw.subarray(from, from + length), at);
    at += length;
  }
  let a: number = 1;
  let s: number = 0;
  for (let i: number = 0; i < raw.length; ++i) {
    a = (a + raw[i]!) % 65521;
    s = (s + a) % 65521;
  }
  writeUint32BigEndian(zlib, at, ((s << 16) | a) >>> 0);

  const header: Uint8Array = new Uint8Array(13);
  writeUint32BigEndian(header, 0, width);
  writeUint32BigEndian(header, 4, height);
  header[8] = 8;
  header[9] = PNG_CHANNEL_COLOUR_TYPES[channels - 1]!;
  return encodeBase64(
    concatBytes([
      Uint8Array.from(PNG_SIGNATURE),
      encodePngChunk("IHDR", header),
      encodePngChunk("IDAT", zlib),
      encodePngChunk("IEND", new Uint8Array(0)),
    ]),
  );
}
