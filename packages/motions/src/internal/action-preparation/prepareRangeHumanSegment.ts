import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { bernstein } from "../prepared-tracks/bernstein";
import { preparePowerHumanSegment } from "./preparePowerHumanSegment";

/**
 * How far one value of a curve's segment ranges between two seconds of it: the
 * width of its Bernstein coefficients there, which bound it without sampling
 * (Farin 2002, "Curves and Surfaces for CAGD", 5th ed., sections 4.2 and 5.8;
 * the hull property Drake's `AddPositionBounds` uses,
 * `kinematic_trajectory_optimization.cc`). The polynomial is moved to the first
 * second and scaled to the span, and its coefficients by power are turned into
 * Bernstein ones, `b_i = sum_k C(i, k) / C(n, k) a_k`.
 */
export function prepareRangeHumanSegment(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  value: number,
): (start: number, end: number) => number {
  const prepare = preparePowerHumanSegment(curve, segment, value);
  const degree: number = curve.degree;
  return (start, end): number => {
    const powers: readonly number[] = prepare(start, end);
    let least: number = Infinity;
    let most: number = -Infinity;
    for (let i: number = 0; i <= degree; ++i) {
      const control: number = bernstein(powers, degree, i);
      least = Math.min(least, control);
      most = Math.max(most, control);
    }
    return most - least;
  };
}
