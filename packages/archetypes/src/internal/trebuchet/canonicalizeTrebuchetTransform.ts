import type { IAutoMovieTransform } from "@automovie/interface";

import { canonicalizeZero } from "./canonicalizeZero";

/**
 * Canonicalize signed zero across every component of a transform.
 *
 * @param transform The transform to normalize.
 * @returns A fresh transform containing no negative-zero components.
 */
export function canonicalizeTrebuchetTransform(
  transform: IAutoMovieTransform,
): IAutoMovieTransform {
  return {
    translation: {
      x: canonicalizeZero(transform.translation.x),
      y: canonicalizeZero(transform.translation.y),
      z: canonicalizeZero(transform.translation.z),
    },
    rotation: {
      x: canonicalizeZero(transform.rotation.x),
      y: canonicalizeZero(transform.rotation.y),
      z: canonicalizeZero(transform.rotation.z),
      w: canonicalizeZero(transform.rotation.w),
    },
    scale: {
      x: canonicalizeZero(transform.scale.x),
      y: canonicalizeZero(transform.scale.y),
      z: canonicalizeZero(transform.scale.z),
    },
  };
}
