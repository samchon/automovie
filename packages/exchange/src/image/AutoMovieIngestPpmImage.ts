import type {
  IAutoMoviePpmImageDecodeOptions,
  IAutoMovieRgb8Image,
  IAutoMovieRgbImage,
} from "@automovie/interface";

import { decodePpmImage } from "../internal/ppm/decodePpmImage";
import { decodePpmImages } from "../internal/ppm/decodePpmImages";
import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";

/** Decodes Netpbm P6 images. */
export namespace AutoMovieIngestPpmImage {
  /**
   * Reads every image of a binary P6 file with the samples as stored.
   *
   * Pixels that the file lacks are black, and a sample above the maximum becomes the
   * maximum. Bytes behind the last image that begin no other are not read. The findings
   * of an image say so.
   *
   * @param bytes Complete file bytes, borrowed for the decode.
   * @param options Transfer convention, header limit of each image and pixel limit of all
   *   of them together.
   * @returns At least one image, in file order.
   * @throws On a malformed first header or an exceeded limit.
   */
  export function decodeAll(
    bytes: Uint8Array,
    options: IAutoMoviePpmImageDecodeOptions,
  ): IImage[] {
    return decodePpmImages(bytes, options);
  }

  /** One image with its samples as stored. */
  export interface IImage extends IAutoMovieRgbImage {
    /** What breaks the format and how it was read. Absent if nothing does. */
    readonly findings?: IAutoMovieGltfInspection.IFinding[];
  }

  /**
   * Reads the first image of a binary P6 file as one byte for each sample.
   * {@link decodeAll} keeps the depth of the file and reads every image.
   *
   * Copies samples under the supplied transfer convention. The raster follows
   * one whitespace byte after maxval. Another maxval than 255 is scaled to it. This,
   * further images, missing pixels and samples above the maximum are named in the
   * findings.
   *
   * @param bytes Complete image bytes, borrowed for the decode.
   * @param options Transfer convention and size limits.
   * @returns Width and height in pixels, owned RGB bytes and the transfer
   *   label.
   * @throws On an unsupported or malformed header or an exceeded limit.
   */
  export function decode(
    bytes: Uint8Array,
    options: IAutoMoviePpmImageDecodeOptions,
  ): IRgb8Image {
    return decodePpmImage(bytes, options);
  }

  /** One image with a byte for each sample. */
  export interface IRgb8Image extends IAutoMovieRgb8Image {
    /** What breaks the format or was changed on reading. Absent if nothing was. */
    findings?: IAutoMovieGltfInspection.IFinding[];
  }
}
