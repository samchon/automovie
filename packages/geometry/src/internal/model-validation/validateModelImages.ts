import {
  IAutoMovieImage,
  type IAutoMovieTextureImageFacts,
} from "@automovie/interface";

import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

import * as AutoMovieGeometryPictureEncodingOperations from "../../operations/AutoMovieGeometryPictureEncodingOperations";
import { COLOUR_TYPES } from "../texture-admission/COLOUR_TYPES";
import { HEADER_CHARACTERS } from "../texture-admission/HEADER_CHARACTERS";
import { readImageFacts } from "./readImageFacts";
import { validateUniqueValues } from "./validateUniqueValues";

const isPaddedBase64 = AutoMovieGeometryPictureEncodingOperations.isPaddedBase64;

/**
 * Admit the images a model carries: unique ids, strict base64 data, and a PNG
 * header the specification allows.
 *
 * The header is the IHDR chunk (W3C PNG, 2nd edition, section 11.2.2): a
 * 13-byte body whose bit depth must be one its colour type allows,
 * compression and filter methods 0, interlace method 0 or 1, and whose edges must be
 * positive and at most the 2^31 − 1 of the format. The longest edge a renderer
 * can store is that renderer's own check. Only the first 44
 * base64 characters are decoded, so a corrupt compressed stream or a wrong
 * checksum after the header passes here and is refused when the viewer
 * decodes the image.
 */
export function validateModelImages(
  images: readonly IAutoMovieImage[] | undefined,
  path: string,
  collector: IViolationAppendRangeSink,
): void {
  if (images === undefined) return;
  const ids: [string, string][] = [];
  images.forEach((image: IAutoMovieImage, index: number): void => {
    const at: string = `${path}[${index}]`;
    ids.push([image.id, `${at}.id`]);
    if (!isPaddedBase64(image.data)) {
      collector.push(
        "type",
        `${at}.data`,
        "image data must be nonempty padded standard base64 without a data: prefix",
        image.data.slice(0, 32),
      );
      return;
    }
    const header: string = atob(image.data.slice(0, HEADER_CHARACTERS));
    const bytes: Uint8Array = Uint8Array.from(
      header,
      (character: string): number => character.charCodeAt(0),
    );
    const facts: IAutoMovieTextureImageFacts | null =
      bytes.length < 29 ? null : readImageFacts(bytes);
    if (facts === null || facts.mediaType !== "image/png") {
      collector.push(
        "type",
        `${at}.data`,
        "image data must be a PNG beginning with its IHDR chunk",
        image.data.slice(0, 32),
      );
      return;
    }
    const length: number =
      (bytes[8]! << 24) | (bytes[9]! << 16) | (bytes[10]! << 8) | bytes[11]!;
    if (
      length !== 13 ||
      COLOUR_TYPES.get(bytes[25]!)?.includes(bytes[24]!) !== true ||
      bytes[26] !== 0 ||
      bytes[27] !== 0 ||
      bytes[28]! > 1
    )
      collector.push(
        "type",
        `${at}.data`,
        "image must be a PNG with a colour type, bit depth and methods the format defines",
        {
          bitDepth: bytes[24],
          colourType: bytes[25],
          compression: bytes[26],
          filter: bytes[27],
          interlace: bytes[28],
        },
      );
    for (const edge of ["width", "height"] as const)
      collector.range(
        `${at}.data`,
        facts[edge],
        1,
        0x7fffffff,
        `image ${edge}`,
      );
  });
  validateUniqueValues(ids, "image id", collector);
}
