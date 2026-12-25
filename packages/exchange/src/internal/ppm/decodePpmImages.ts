import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import type { AutoMovieIngestPpmImage } from "../../image/AutoMovieIngestPpmImage";
import { takePart } from "../fault/takePart";
import type { IPpmReading } from "./IPpmReading";
import { readPpmImage } from "./readPpmImage";

/**
 * Decode every image of a raw P6 file. They follow one another without a byte
 * between them. Bytes that begin no further image end the sequence, with a finding
 * of the last one.
 *
 * @reference Netpbm, ppm(5): "A PPM file consists of a sequence of one or more
 *   PPM images. There are no data, delimiters, or padding before, after, or
 *   between images."
 */
export function decodePpmImages(
  bytes: Uint8Array,
  options: IAutoMoviePpmImageDecodeOptions,
): AutoMovieIngestPpmImage.IImage[] {
  const readings: IPpmReading[] = [readPpmImage(bytes, options, 0)];
  let left: number = options.maxPixels;
  for (;;) {
    const { image, end, findings }: IPpmReading = readings[readings.length -
      1]!;
    left -= image.width * image.height;
    if (end === bytes.length) break;
    const next: IPpmReading | null = takePart(
      findings,
      (): IPpmReading => readPpmImage(bytes, options, end, left),
      null,
      "The bytes behind the image were not read.",
    );
    if (next === null) break;
    readings.push(next);
  }
  return readings.map(
    ({ image, findings }: IPpmReading): AutoMovieIngestPpmImage.IImage => ({
      ...image,
      ...(findings.length === 0 ? {} : { findings }),
    }),
  );
}
