import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IExactCurve } from "./IExactCurve";
import type { IWayPart } from "./IWayPart";
import { fitExact } from "./fitExact";
import { tellWay } from "./tellWay";

/**
 * Join exact attitudes by a spline of their four numbers that keeps an angle.
 *
 * Numbers that lie at a distance `e` from those of an attitude have a direction at most `asin(e)`
 * away from them, which is a turn of twice that angle.
 *
 * @param knots Parameters in rising order, with every one at which a derivative jumps.
 * @param rests Whether the attitude rests at its begin and at its end.
 * @param former The attitude from which this stretch goes on, or `null`.
 * @param tolerance Greatest angle to the exact attitude, degrees.
 * @param findings Gets a tolerance that needs too many knots, with the angle that is proven.
 * @param work Observer of this spline alone.
 *
 * @reference [K. Shoemake, Animating Rotation with Quaternion Curves, SIGGRAPH 1985, pp. 245–254](https://doi.org/10.1145/325334.325242): antipode-aligned quaternion spline interpolation on `S³`.
 */
export function fitTurns(
  exact: IExactCurve,
  knots: readonly number[],
  rests: readonly [begin: boolean, end: boolean],
  former: readonly number[] | null,
  tolerance: number,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): IWayPart {
  const allowed: number = AutoMovieGeometryMath.sin(
    AutoMovieGeometryMath.radians(Math.min(180, tolerance)) / 2,
  );
  const { part, missed } = fitExact(exact, knots, { rests, bend: null }, { former }, allowed, work);
  if (missed > allowed) {
    const angle: number = 2 *
      AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.asin(Math.min(1, missed)));
    findings.push(tellWay({
      kind: "range",
      value: tolerance,
      expected: "A tolerance that at most 4096 attitudes keep",
      reason: `The attitude along this way is not proven to keep ${tolerance} degrees with 4096 attitudes or with the shortest interval between them. It can miss by up to ${angle} degrees.`,
      fix: "State a greater tolerance of the angle.",
    }, ["tolerance", "angle"]));
  }
  return part;
}
