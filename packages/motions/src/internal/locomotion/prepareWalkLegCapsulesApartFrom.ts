import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { WALK_LEG_CAPSULES_DEGENERATE } from "./WALK_LEG_CAPSULES_DEGENERATE";

/**
 * Ericson's pair-dependent closest-points rule with the first axis supplied.
 */
export function prepareWalkLegCapsulesApartFrom(
  p1: IAutoMovieVector3,
  d1: IAutoMovieVector3,
  a: number,
  p2: IAutoMovieVector3,
  q2: IAutoMovieVector3,
): number {
  const d2: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(q2, p2);
  const r: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(p1, p2);
  const e: number = AutoMovieCoreVector3.dot(d2, d2);
  const f: number = AutoMovieCoreVector3.dot(d2, r);
  let s: number;
  let t: number;
  if (a <= WALK_LEG_CAPSULES_DEGENERATE && e <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = 0;
  } else if (a <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = Math.min(1, Math.max(0, f / e));
  } else {
    const c: number = AutoMovieCoreVector3.dot(d1, r);
    if (e <= WALK_LEG_CAPSULES_DEGENERATE) {
      t = 0;
      s = Math.min(1, Math.max(0, -c / a));
    } else {
      const b: number = AutoMovieCoreVector3.dot(d1, d2);
      const denom: number = a * e - b * b;
      s =
        denom > WALK_LEG_CAPSULES_DEGENERATE
          ? Math.min(1, Math.max(0, (b * f - c * e) / denom))
          : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = Math.min(1, Math.max(0, -c / a));
      } else if (t > 1) {
        t = 1;
        s = Math.min(1, Math.max(0, (b - c) / a));
      }
    }
  }
  return AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(
      AutoMovieCoreVector3.add(p1, AutoMovieCoreVector3.scale(d1, s)),
      AutoMovieCoreVector3.add(p2, AutoMovieCoreVector3.scale(d2, t)),
    ),
  );
}
