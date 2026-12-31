import {
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IMassWorld } from "./IMassWorld";
import { cutVectorTerms } from "./cutVectorTerms";
import { listCurveKnots } from "./listCurveKnots";

/**
 * Check a recorded mass against a moving ball, including either side of
 * each knot. On a common span their difference is cubic. Its four Bézier
 * controls bound it by convexity. Split only a hull that crosses the ball.
 *
 * @returns A second at which reach failed or remains undecided, if any.
 */
export function checkMassReach(
  centre: IAutoMovieStagedCurve,
  { middle, fixed, span }: AutoMovieKinematicsMassMovement.IReach,
  { frame, tolerance, near, work }: Pick<IMassWorld, "frame" | "tolerance" | "near" | "work">,
): number | undefined {
  const limit = span + tolerance;
  const { times } = centre;
  const from = times[0]!;
  const to = times[times.length - 1]!;
  const knots = listCurveKnots(middle, from, to);
  const control = (v: IAutoMovieVector3): AutoMovieVector3Tuple =>
    fixed ? [v.x, v.y, v.z] : [0, frame.enter(v).y, 0];
  let next = 0;
  let begin = from;
  for (let i = 1; i < times.length;) {
    while (next < knots.length && knots[next]! <= begin) ++next;
    const end = Math.min(times[i]!, knots[next] ?? to);
    if (end === times[i]) ++i;
    const a = cutVectorTerms(centre, { begin, end });
    const b = cutVectorTerms(middle, { begin, end });
    const p = AutoMovieGeometryVector3.subtract(a[0]!, b[0]!);
    const q = AutoMovieGeometryVector3.subtract(a[1]!, b[1]!);
    const r = AutoMovieGeometryVector3.subtract(a[2]!, b[2]!);
    const s = AutoMovieGeometryVector3.subtract(a[3]!, b[3]!);
    const open = visit([
      control(p),
      control(AutoMovieGeometryVector3.addScaled(p, q, 1 / 3)),
      control(AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(p, q, 2 / 3), r, 1 / 3)),
      control(AutoMovieGeometryVector3.add(p, AutoMovieGeometryVector3.add(q, AutoMovieGeometryVector3.add(r, s)))),
    ], begin, end);
    if (open !== undefined) return open;
    begin = end;
  }
  return undefined;

  function visit(points: readonly AutoMovieVector3Tuple[], left: number, right: number): number | undefined {
    work?.debit("operations");
    if (outside(points[0]!)) return left;
    if (outside(points[3]!)) return right;
    if (!outside(points[1]!) && !outside(points[2]!)) return undefined;
    const mid = left + (right - left) / 2;
    if (mid === left || mid === right || right - left <= near) return mid;
    const [before, after] = AutoMovieGeometryBernsteinSubdivision64.split(points, 0.5);
    return visit(before, left, mid) ?? visit(after, mid, right);
  }

  function outside([x, y, z]: AutoMovieVector3Tuple): boolean {
    return AutoMovieGeometryMath.hypot(x, y, z) > limit;
  }
}
