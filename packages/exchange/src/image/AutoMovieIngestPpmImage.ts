import type {
  IAutoMoviePpmImageDecodeOptions,
  IAutoMovieRgb8Image,
} from "@automovie/interface";

import { decodePpmImage } from "../internal/ppm/decodePpmImage";

/** Decodes one Netpbm P6 RGB8 image. */
export namespace AutoMovieIngestPpmImage {
  /**
   * Reads a binary P6 raster with maxval 255 under explicit size limits.
   *
   * Copies samples under the supplied transfer convention. The raster follows
   * one whitespace byte after maxval and takes exactly three bytes per pixel.
   *
   * @param bytes Complete image bytes, borrowed for the decode.
   * @param options Transfer convention and size limits.
   * @returns Width and height in pixels, owned RGB bytes and the transfer
   *   label.
   * @throws On an unsupported header, invalid budget, or a raster length mismatch.
   */
  export function decode(
    bytes: Uint8Array,
    options: IAutoMoviePpmImageDecodeOptions,
  ): IAutoMovieRgb8Image {
    return decodePpmImage(bytes, options);
  }
}
