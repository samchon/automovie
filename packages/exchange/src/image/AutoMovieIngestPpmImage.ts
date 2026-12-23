import type {
  IAutoMoviePpmImageDecodeOptions,
  IAutoMovieRgb8Image,
  IAutoMovieRgbImage,
} from "@automovie/interface";

import { decodePpmImage } from "../internal/ppm/decodePpmImage";
import { decodePpmImages } from "../internal/ppm/decodePpmImages";

/** Decodes Netpbm P6 images. */
export namespace AutoMovieIngestPpmImage {
  /**
   * Reads every image of a binary P6 file with the samples as stored.
   *
   * @param bytes Complete file bytes, borrowed for the decode.
   * @param options Transfer convention, header limit of each image and pixel limit of all
   *   of them together.
   * @returns At least one image, in file order.
   * @throws On a malformed header, an exceeded limit, an incomplete raster or a sample
   *   above the maximum.
   */
  export function decodeAll(
    bytes: Uint8Array,
    options: IAutoMoviePpmImageDecodeOptions,
  ): IImage[] {
    return decodePpmImages(bytes, options);
  }

  /** One image with its samples as stored. */
  export type IImage = IAutoMovieRgbImage;

  /**
   * Reads the one image of a binary P6 file with maxval 255 under explicit size limits.
   * {@link decodeAll} reads any other maximum and several images.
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
