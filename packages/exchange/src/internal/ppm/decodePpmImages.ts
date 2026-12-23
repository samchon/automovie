import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import type { AutoMovieIngestPpmImage } from "../../image/AutoMovieIngestPpmImage";
import { readPpmImage } from "./readPpmImage";

/**
 * Decode every image of a raw P6 file. They follow one another without a byte
 * between them.
 *
 * @reference Netpbm, ppm(5): "A PPM file consists of a sequence of one or more
 *   PPM images. There are no data, delimiters, or padding before, after, or
 *   between images."
 */
export function decodePpmImages(
  bytes: Uint8Array,
  options: IAutoMoviePpmImageDecodeOptions,
): AutoMovieIngestPpmImage.IImage[] {
  const images: AutoMovieIngestPpmImage.IImage[] = [];
  let at: number = 0;
  let left: number = options.maxPixels;
  do {
    const { image, end }: ReturnType<typeof readPpmImage> = readPpmImage(
      bytes,
      { ...options, maxPixels: left },
      at,
    );
    images.push(image);
    at = end;
    left -= image.width * image.height;
  } while (at < bytes.length);
  return images;
}
