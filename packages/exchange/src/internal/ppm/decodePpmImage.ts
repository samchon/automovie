import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import type { AutoMovieIngestPpmImage } from "../../image/AutoMovieIngestPpmImage";
import type { IPpmReading } from "./IPpmReading";
import { readPpmImage } from "./readPpmImage";

/**
 * Decode the first image of a raw P6 file to bytes. Another maxval than 255 is
 * scaled to it, with a finding, and so are bytes behind the image named.
 *
 * @throws As `readPpmImage` does.
 */
export function decodePpmImage(
  bytes: Uint8Array,
  options: IAutoMoviePpmImageDecodeOptions,
): AutoMovieIngestPpmImage.IRgb8Image {
  const {
    image: { width, height, maximum, samples, transfer },
    end,
    findings,
  }: IPpmReading = readPpmImage(bytes, options, 0);
  let rgb8: Uint8Array;
  if (maximum === 255 && samples instanceof Uint8Array) rgb8 = samples;
  else {
    rgb8 = Uint8Array.from(samples, (sample: number): number =>
      Math.round((sample * 255) / maximum),
    );
    findings.push({
      path: "maxval",
      reason: `The file has maxval ${maximum}. Its samples were scaled to 255; decodeAll keeps them as stored.`,
    });
  }
  if (end !== bytes.length)
    findings.push({
      path: `byte ${end}`,
      reason: `${bytes.length - end} bytes follow the first image and were not read; decodeAll reads a sequence.`,
    });
  return {
    width,
    height,
    rgb8,
    transfer,
    ...(findings.length === 0 ? {} : { findings }),
  };
}
