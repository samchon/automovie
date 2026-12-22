import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometrySortedSearchOperations as Sorted,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { IGaitKnot } from "./IGaitKnot";
import type { IGaitMotion } from "./IGaitMotion";

/** Prepare a root path that comes to rest at every knot, as between bearings. */
export function easeKnots(knots: readonly IGaitKnot[]): (second: number) => IGaitMotion {
  const seconds: Float64Array = Float64Array.from(knots, (knot: IGaitKnot): number => knot.second);
  function rest({ position, heading }: IGaitKnot): IGaitMotion {
    return { position, heading, velocity: { x: 0, y: 0, z: 0 }, turning: 0 };
  }
  return (second: number): IGaitMotion => {
    if (second <= seconds[0]!) return rest(knots[0]!);
    if (second >= seconds.at(-1)!) return rest(knots.at(-1)!);
    const k: number = Sorted.locateSpan(seconds, second);
    const from: IGaitKnot = knots[k]!, to: IGaitKnot = knots[k + 1]!;
    const span: number = to.second - from.second;
    const time: number = Math3.clamp((second - from.second) / span, 0, 1);
    const share: number = Ease.smootherstep(time);
    const rate: number = Ease.smootherstepRate(time) / span;
    return {
      position: V.prepareLerp(from.position, to.position)(share),
      heading: from.heading + (to.heading - from.heading) * share,
      velocity: V.scale(V.subtract(to.position, from.position), rate),
      turning: (to.heading - from.heading) * rate,
    };
  };
}
