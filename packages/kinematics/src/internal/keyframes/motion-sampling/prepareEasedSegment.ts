import { AutoMovieGeometryKeyframesOperations } from "@automovie/geometry";
import type { IAutoMovieKeyframe } from "@automovie/interface";

import { prepareCubicBezierEasing } from "./prepareCubicBezierEasing";

const prepareEase = AutoMovieGeometryKeyframesOperations.prepareEase;

/**
 * One eased segment between two keys, by the clip's second.
 */
export function prepareEasedSegment<T>(
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  interior: (u: number) => T,
): (t: number) => T {
  const end: number = hi.time;
  // A rounded ratio can reach one before the key.
  if (lo.easing === "step") return (t: number): T => interior(t < end ? 0 : 1);
  const start: number = lo.time;
  const span: number = end - start;
  const ease: (ratio: number) => number =
    lo.easing === "cubicBezier" && lo.bezier !== null
      ? prepareCubicBezierEasing(lo.bezier)
      : prepareEase(lo.easing);
  return (t: number): T => interior(ease((t - start) / span));
}
