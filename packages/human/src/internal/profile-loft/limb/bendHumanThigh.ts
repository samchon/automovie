import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { locateHumanThighBend } from "./locateHumanThighBend";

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
  const change: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(to, from);
  const bend = locateHumanThighBend(change, leave, reach, held);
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
    upper: AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometrySolidVector.combine([
        [1, change],
        [-bend - rest / 2, leave],
        [-rest / 2, reach],
      ]),
      1 / bend,
    ),
    lower: AutoMovieGeometrySolidVector.scale(
      AutoMovieGeometrySolidVector.combine([
        [1, change],
        [-bend / 2, leave],
        [-rest - bend / 2, reach],
      ]),
      -1 / rest,
    ),
  };
}
