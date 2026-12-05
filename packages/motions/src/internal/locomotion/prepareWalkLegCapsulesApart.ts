import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { WALK_LEG_CAPSULES_DEGENERATE } from "./WALK_LEG_CAPSULES_DEGENERATE";

/**
 * Prepare one capsule axis for its segment-distance tests (Ericson 2005,
 * Real-Time Collision Detection, 5.1.9).
 * Parameter from: The axis's first endpoint, world metres.
 * Parameter to: The axis's second endpoint, world metres.
 * Returns: The least distance, metres, from this axis to another segment
 * given by its endpoints.
 */
export function prepareWalkLegCapsulesApart(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (otherFrom: IAutoMovieVector3, otherTo: IAutoMovieVector3) => number {
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    to,
    from,
  );
  const squared: number = AutoMovieEngineVector3.dot(direction, direction);
  return (otherFrom: IAutoMovieVector3, otherTo: IAutoMovieVector3): number =>
    apartFrom(from, direction, squared, otherFrom, otherTo);
}

/**
 * Ericson's pair-dependent closest-points rule with the first axis supplied.
 */
function apartFrom(
  p1: IAutoMovieVector3,
  d1: IAutoMovieVector3,
  a: number,
  p2: IAutoMovieVector3,
  q2: IAutoMovieVector3,
): number {
  const d2: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(q2, p2);
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p1, p2);
  const e: number = AutoMovieEngineVector3.dot(d2, d2);
  const f: number = AutoMovieEngineVector3.dot(d2, r);
  let s: number;
  let t: number;
  if (a <= WALK_LEG_CAPSULES_DEGENERATE && e <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = 0;
  } else if (a <= WALK_LEG_CAPSULES_DEGENERATE) {
    s = 0;
    t = Math.min(1, Math.max(0, f / e));
  } else {
    const c: number = AutoMovieEngineVector3.dot(d1, r);
    if (e <= WALK_LEG_CAPSULES_DEGENERATE) {
      t = 0;
      s = Math.min(1, Math.max(0, -c / a));
    } else {
      const b: number = AutoMovieEngineVector3.dot(d1, d2);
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
  return AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(p1, AutoMovieEngineVector3.scale(d1, s)),
      AutoMovieEngineVector3.add(p2, AutoMovieEngineVector3.scale(d2, t)),
    ),
  );
}
