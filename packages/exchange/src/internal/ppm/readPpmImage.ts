import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import type { AutoMovieIngestPpmImage } from "../../image/AutoMovieIngestPpmImage";

/**
 * Read the raw P6 image that starts at a byte of a file.
 *
 * Comments may stand before a number of the header, and exactly one whitespace
 * byte parts the header from the raster. A raster byte that happens to be
 * whitespace or `#` is pixel data and is never skipped. A sample takes one byte
 * up to a maximum of 255 and two above it, the high one first. Netpbm normally
 * specifies BT.709, and sRGB is its documented common variation; the decoder
 * keeps the samples as stored and converts no colour.
 *
 * @reference Netpbm, ppm(5): "Each sample is represented in pure binary by
 *   either 1 or 2 bytes. If the Maxval is less than 256, it is 1 byte.
 *   Otherwise, it is 2 bytes. The most significant byte is first."
 * @param bytes The complete file; it is only read.
 * @param options The positive header and pixel budgets and the transfer the
 *   image is declared under.
 * @param from Byte at which the image starts.
 * @returns The image and the byte after it.
 * @throws For a nonpositive budget, a malformed header, an incomplete raster, a
 *   sample above the maximum, or dimensions beyond `maxPixels`.
 */
export function readPpmImage(
  bytes: Uint8Array,
  options: IAutoMoviePpmImageDecodeOptions,
  from: number,
): { image: AutoMovieIngestPpmImage.IImage; end: number } {
  if (options.maxPixels <= 0 || options.maxHeaderBytes <= 0)
    throw new Error("PPM decoding requires positive pixel and header budgets");
  function whitespace(byte: number): boolean {
    return byte === 32 || (byte >= 9 && byte <= 13);
  }
  if (
    bytes[from] !== 80 ||
    bytes[from + 1] !== 54 ||
    !whitespace(bytes[from + 2]!)
  )
    throw new Error("Only a raw P6 image is supported");
  let cursor: number = from + 2;
  function advance(): void {
    if (++cursor - from > options.maxHeaderBytes || cursor >= bytes.length)
      throw new Error("PPM header is truncated or exceeds maxHeaderBytes");
  }
  function token(): number {
    while (cursor < bytes.length) {
      if (bytes[cursor] === 35) {
        while (bytes[cursor] !== 10 && bytes[cursor] !== 13) advance();
      } else if (!whitespace(bytes[cursor])) break;
      advance();
    }
    let value: number = 0,
      digits: number = 0;
    while (bytes[cursor] >= 48 && bytes[cursor] <= 57) {
      value = value * 10 + bytes[cursor] - 48;
      digits++;
      if (!Number.isSafeInteger(value))
        throw new Error("PPM numeric header exceeds safe integer precision");
      advance();
    }
    if (!digits || !(whitespace(bytes[cursor]) || bytes[cursor] === 35))
      throw new Error("PPM header requires decimal integer tokens");
    return value;
  }
  const width: number = token(),
    height: number = token(),
    maximum: number = token();
  if (maximum < 1 || maximum > 65_535)
    throw new Error("PPM maxval must be from 1 to 65535");
  if (!whitespace(bytes[cursor]) || cursor + 1 - from > options.maxHeaderBytes)
    throw new Error(
      "PPM raster needs exactly one whitespace delimiter within the header budget",
    );
  cursor++;
  const pixels: number = width * height;
  if (
    width <= 0 ||
    height <= 0 ||
    !Number.isSafeInteger(pixels) ||
    pixels > options.maxPixels
  )
    throw new Error("PPM dimensions are invalid or exceed maxPixels");
  const count: number = 3 * pixels;
  const end: number = cursor + count * (maximum < 256 ? 1 : 2);
  if (end > bytes.length)
    throw new Error("PPM requires one complete raster for each header");
  let samples: Uint8Array | Uint16Array;
  if (maximum < 256) samples = new Uint8Array(bytes.subarray(cursor, end));
  else {
    samples = new Uint16Array(count);
    for (let index: number = 0; index < count; ++index)
      samples[index] =
        bytes[cursor + 2 * index]! * 256 + bytes[cursor + 2 * index + 1]!;
  }
  const over: number =
    maximum === 255
      ? -1
      : samples.findIndex((sample: number): boolean => sample > maximum);
  if (over >= 0)
    throw new Error(
      `PPM sample ${over % 3} of pixel ${Math.floor(over / 3) % width}, ${Math.floor(over / 3 / width)} is ${samples[over]}, above the maxval ${maximum}`,
    );
  return {
    image: { width, height, maximum, samples, transfer: options.transfer },
    end,
  };
}
