import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometrySortedSearchOperations as Sorted,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { IGaitKnot } from "./IGaitKnot";
import type { IGaitRoot } from "./IGaitRoot";

/** Prepare a root path that comes to rest at every knot, as between bearings. */
export function easeKnots(knots: readonly IGaitKnot[]): (second: number) => IGaitRoot {
  const seconds: Float64Array = Float64Array.from(knots, (knot: IGaitKnot): number => knot.second);
  function rest({ position, heading }: IGaitKnot): IGaitRoot {
    return { position, heading };
  }
  return (second: number): IGaitRoot => {
    if (second <= seconds[0]!) return rest(knots[0]!);
    if (second >= seconds.at(-1)!) return rest(knots.at(-1)!);
    const k: number = Sorted.locateSpan(seconds, second);
    const from: IGaitKnot = knots[k]!, to: IGaitKnot = knots[k + 1]!;
    const share: number = Ease.smootherstep(Math3.clamp((second - from.second) / (to.second - from.second), 0, 1));
    return { position: V.prepareLerp(from.position, to.position)(share),
      heading: from.heading + (to.heading - from.heading) * share };
  };
}
