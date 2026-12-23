import type {
  IAutoMoviePpmImageDecodeOptions,
  IAutoMovieRgb8Image,
} from "@automovie/interface";

import { readPpmImage } from "./readPpmImage";

/**
 * Decode a file of one raw P6 image with maxval 255 to its bytes.
 *
 * @todo Waits for the interface: `IAutoMovieRgb8Image` must hold the maximum and
 *   samples of two bytes. Then every image of `readPpmImage` fits it.
 * @throws As `readPpmImage` does, and on another maxval or bytes after the
 *   image.
 */
export function decodePpmImage(
  bytes: Uint8Array,
  options: IAutoMoviePpmImageDecodeOptions,
): IAutoMovieRgb8Image {
  const {
    image: { width, height, maximum, samples, transfer },
    end,
  }: ReturnType<typeof readPpmImage> = readPpmImage(bytes, options, 0);
  if (maximum !== 255 || !(samples instanceof Uint8Array))
    throw new Error(
      `The PPM image has maxval ${maximum}; decode returns the bytes of maxval 255, and decodeAll the samples of any`,
    );
  if (end !== bytes.length)
    throw new Error(
      "The PPM file has trailing bytes after its image; decodeAll reads a sequence",
    );
  return { width, height, rgb8: samples, transfer };
}
