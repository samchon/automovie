import type { IAutoMovieSoftBodyResolvedAnchor } from "@automovie/interface";

/**
 * Overwrite each resolved hard target in the working position buffer, leaving
 * unrelated particles untouched.
 */
export function applySoftBodyResolvedAnchors(
  position: Float64Array<ArrayBufferLike>,
  anchors: readonly IAutoMovieSoftBodyResolvedAnchor[],
): void {
  for (const anchor of anchors) {
    const base: number = anchor.particle * 3;
    position[base] = anchor.position.x;
    position[base + 1] = anchor.position.y;
    position[base + 2] = anchor.position.z;
  }
}
