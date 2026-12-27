import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Two parabolas with a common tangent from the seat to the fold.
 *
 * @param from Skin at the seat in millimetres left, up and forward.
 * @param to Skin at the fold in the same frame.
 * @param leave Tangent at the seat in millimetres per whole interval.
 * @param reach Tangent at the fold in the same units.
 * @param held Share from zero to one that the bands hold the fold.
 * @param wall Minimum left coordinate at a share of the way down the thigh.
 * @returns The share at the join and the coefficients measured from each end.
 */
export function bendHumanThigh(
  from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, leave: AutoMovieVector3Tuple, reach: AutoMovieVector3Tuple, held: number,
  wall?: (share: number) => number,
): {
  readonly bend: number;
  readonly from: AutoMovieVector3Tuple;
  readonly leave: AutoMovieVector3Tuple;
  readonly to: AutoMovieVector3Tuple;
  readonly reach: AutoMovieVector3Tuple;
  readonly upper: AutoMovieVector3Tuple;
  readonly lower: AutoMovieVector3Tuple;
} {
  const change: AutoMovieVector3Tuple = V.sub(to, from);
  // Across the bone let D be the tangent change and M the displacement beyond
  // the mean tangent. At a join b the second derivatives are D + 2M/b and
  // D - 2M/(1-b). Equal lengths give (D.M)b(1-b) = (M.M)(2b-1).
  // Solving for 2b-1 avoids subtracting almost equal lengths near halfway.
  const x: number = change[0] - (leave[0] + reach[0]) / 2;
  const z: number = change[2] - (leave[2] + reach[2]) / 2;
  const twice: number = 2 * (x * x + z * z);
  const dot: number = x * (reach[0] - leave[0]) + z * (reach[2] - leave[2]);
  const offset: number = twice > 0
    ? dot / (Math.sqrt(twice * twice + dot * dot) + twice)
    : 0;
  const free: number = Math.min(1 - CLOSE, Math.max(CLOSE, (1 + offset) / 2));
  // Behind, the seat stays full longer where the bands hold it.
  const across: number = V.norm([change[0], 0, change[2]]);
  const fold: number = change[1] === 0
    ? 0.5
    : 1 - Math.min(0.5, Math.max(CLOSE, 2 * TIGHT * across / (change[1] * change[1])));
  const bend: number = free + held * (fold - free);
  const rest: number = 1 - bend;
  if (wall) {
    // The inner controls of these two quadratic Beziers lie at b/2 and
    // (1+b)/2. Their common end lies on the segment between the controls.
    // Keeping both inside the half-space protects every intermediate ray.
    const first = 2 * (wall(bend / 2) - from[0]) / bend;
    const last = 2 * (to[0] - wall(1 - rest / 2)) / rest;
    if (leave[0] < first) leave = [first, leave[1], leave[2]];
    if (reach[0] > last) reach = [last, reach[1], reach[2]];
  }
  return {
    bend,
    from,
    leave,
    to,
    reach,
    upper: V.scale(
      V.combine([
        [1, change],
        [-bend - rest / 2, leave],
        [-rest / 2, reach],
      ]),
      1 / bend,
    ),
    lower: V.scale(
      V.combine([
        [1, change],
        [-bend / 2, leave],
        [-rest - bend / 2, reach],
      ]),
      -1 / rest,
    ),
  };
}
/** ESTIMATE: each side of the turn spans at least this share of the distance from seat to fold. */
const CLOSE: number = 0.35;

/** ESTIMATE: radius in millimetres of the tight turn where bands hold the back of the thigh. */
const TIGHT: number = 32;
