import { AutoMovieGeometryAnimationChannelsOperations } from "@automovie/geometry";
const canBlendDifference = AutoMovieGeometryAnimationChannelsOperations.canBlendDifference;

/**
 * Blend two channel values linearly by `t`.
 *
 * Finite endpoints of opposite signs whose difference overflows are weighted
 * before adding, so the overflow never enters the convex blend.
 */
export function blendScalar(start: number, end: number, t: number): number {
  const difference: number = end - start;
  return canBlendDifference(start, end, difference)
    ? start + difference * t
    : (1 - t) * start + t * end;
}
