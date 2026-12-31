import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import { ImportFault } from "../fault/ImportFault";
import type { IPpmHeader } from "./IPpmHeader";

/**
 * Parse one Netpbm raw P6 header starting at `from` without reading any raster
 * pixel bytes, enforcing explicit header and pixel budgets upfront.
 *
 * @reference Netpbm, ppm(5): raw P6 header grammar and 1/2-byte sample sizing.
 */
export function parsePpmHeader(
  bytes: Uint8Array,
  options: Pick<IAutoMoviePpmImageDecodeOptions, "maxPixels" | "maxHeaderBytes">,
  from: number,
  left: number = options.maxPixels,
): IPpmHeader {
  if (
    !Number.isSafeInteger(options.maxPixels) ||
    options.maxPixels <= 0 ||
    !Number.isSafeInteger(options.maxHeaderBytes) ||
    options.maxHeaderBytes <= 0
  )
    throw new Error("PPM decoding requires positive pixel and header budgets");

  function whitespace(byte: number | undefined): boolean {
    return byte === 32 || (byte !== undefined && byte >= 9 && byte <= 13);
  }
  let cursor: number = from;
  function fail(reason: string): never {
    throw new ImportFault(`byte ${cursor}`, reason);
  }
  if (
    bytes[from] !== 80 ||
    bytes[from + 1] !== 54 ||
    !whitespace(bytes[from + 2])
  )
    fail("No raw P6 image begins here.");
  cursor += 2;
  function advance(): void {
    if (++cursor - from > options.maxHeaderBytes)
      throw new Error("PPM header exceeds maxHeaderBytes");
    if (cursor >= bytes.length) fail("The header is truncated.");
  }
  function token(): number {
    while (cursor < bytes.length) {
      if (bytes[cursor] === 35) {
        while (bytes[cursor] !== 10 && bytes[cursor] !== 13) advance();
      } else if (!whitespace(bytes[cursor])) break;
      advance();
    }
    let value: number = 0;
    let digits: number = 0;
    while (bytes[cursor]! >= 48 && bytes[cursor]! <= 57) {
      value = value * 10 + bytes[cursor]! - 48;
      digits++;
      if (!Number.isSafeInteger(value))
        fail("A number of the header exceeds safe integer precision.");
      advance();
    }
    if (!digits || !(whitespace(bytes[cursor]) || bytes[cursor] === 35))
      fail("The header needs decimal integer tokens.");
    return value;
  }
  const width: number = token();
  const height: number = token();
  const maximum: number = token();
  if (maximum < 1 || maximum > 65_535)
    fail(`The maxval is ${maximum}, but it must be from 1 to 65535.`);
  if (!whitespace(bytes[cursor]))
    fail("The raster needs exactly one whitespace delimiter before it.");
  cursor++;
  if (cursor - from > options.maxHeaderBytes)
    throw new Error("PPM header exceeds maxHeaderBytes");
  if (width <= 0 || height <= 0)
    fail(`The image has ${width} by ${height} pixels.`);
  const pixels: number = width * height;
  if (!Number.isSafeInteger(pixels) || pixels > left)
    throw new Error("PPM dimensions exceed maxPixels");
  const expectedSamples: number = 3 * pixels;
  const sampleBytes: 1 | 2 = maximum < 256 ? 1 : 2;
  const rasterBytes: number = expectedSamples * sampleBytes;
  if (!Number.isSafeInteger(rasterBytes))
    throw new Error("PPM dimensions exceed maxPixels");
  const rasterEnd: number = Math.min(cursor + rasterBytes, bytes.length);
  return {
    width,
    height,
    maximum,
    rasterStart: cursor,
    rasterEnd,
    expectedSamples,
    sampleBytes,
  };
}
