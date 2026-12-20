import type { IAutoMovieTextureImageFacts } from "@automovie/interface";

import { readHdr } from "../texture-admission/readHdr";
import { readJpeg } from "../texture-admission/readJpeg";
import { readPng } from "../texture-admission/readPng";
import { readWebp } from "../texture-admission/readWebp";

/**
 * Probe PNG, JPEG, WebP and Radiance dimension headers in order, returning
 * media/edge facts or null.
 */
export function readImageFacts(
  bytes: Uint8Array | null | undefined,
): IAutoMovieTextureImageFacts | null {
  if (bytes === null || bytes === undefined) return null;
  return readPng(bytes) ?? readJpeg(bytes) ?? readWebp(bytes) ?? readHdr(bytes);
}
