import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../fault/ImportFault";
import type { IPpmReading } from "./IPpmReading";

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
 * Samples that the file lacks are 0, and one above the maximum becomes the maximum.
 * Findings say so.
 *
 * @reference Netpbm, ppm(5): "Each sample is represented in pure binary by
 *   either 1 or 2 bytes. If the Maxval is less than 256, it is 1 byte.
 *   Otherwise, it is 2 bytes. The most significant byte is first."
 * @param bytes The complete file; it is only read.
 * @param options The positive header and pixel budgets and the transfer the
 *   image is declared under.
 * @param from Byte at which the image starts.
 * @param left Pixels that the images before it leave of the budget.
 * @throws An {@link ImportFault} where no P6 header stands, and any other error for a
 *   budget that is not positive or is passed.
 */
export function readPpmImage(
  bytes: Uint8Array,
  options: IAutoMoviePpmImageDecodeOptions,
  from: number,
  left: number = options.maxPixels,
): IPpmReading {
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
    let value: number = 0,
      digits: number = 0;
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
  const width: number = token(),
    height: number = token(),
    maximum: number = token();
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

  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const count: number = 3 * pixels;
  const size: number = maximum < 256 ? 1 : 2;
  const end: number = Math.min(cursor + count * size, bytes.length);
  const present: number = Math.floor((end - cursor) / size);
  if (present < count)
    findings.push({
      path: "raster",
      reason: `Only ${present} of ${count} samples are there. The others were read as 0.`,
    });
  let samples: Uint8Array | Uint16Array;
  if (size === 1) {
    samples = new Uint8Array(count);
    samples.set(bytes.subarray(cursor, end));
  } else {
    samples = new Uint16Array(count);
    for (let index: number = 0; index < present; ++index)
      samples[index] =
        bytes[cursor + 2 * index]! * 256 + bytes[cursor + 2 * index + 1]!;
  }
  if (maximum !== 255 && maximum !== 65_535) {
    let over: number = 0;
    let first: string = "";
    samples.forEach((sample: number, index: number): void => {
      if (sample <= maximum) return;
      if (over++ === 0)
        first = `sample ${index % 3} of pixel ${Math.floor(index / 3) % width}, ${Math.floor(index / 3 / width)} is ${sample}`;
      samples[index] = maximum;
    });
    if (over !== 0)
      findings.push({
        path: "raster",
        reason: `${over} samples are above the maxval ${maximum} and became it; ${first}.`,
      });
  }
  return {
    image: { width, height, maximum, samples, transfer: options.transfer },
    end,
    findings,
  };
}
