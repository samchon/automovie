import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/*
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

/** Convert a prepared polynomial over a subinterval to its Bernstein controls. */
export function prepareBernsteinHumanSegment(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  value: number,
): (start: number, end: number) => readonly number[] {
  const prepare = preparePowerHumanSegment(curve, segment, value);
  const degree: number = curve.degree;
  return (start, end): readonly number[] => {
    const powers: readonly number[] = prepare(start, end);
    return Array.from({ length: degree + 1 }, (_unused, i): number =>
      bernstein(powers, degree, i),
    );
  };
}

/** Move a segment's power coefficients onto the subinterval's unit clock. */
function preparePowerHumanSegment(
  curve: IAutoMovieMotionHumanPreparedCurve,
  segment: number,
  value: number,
): (start: number, end: number) => readonly number[] {
  const n: number = curve.degree;
  const values: number = curve.width === 4 ? 3 : curve.width;
  const first: number = (segment * values + value) * (n + 1);
  const own: readonly number[] = curve.coefficients.slice(first, first + n + 1);
  const time: number = curve.times[segment]!;
  return (start: number, end: number): readonly number[] => {
    const moved: number[] = [...own];
    // Synthetic division moves the origin to the first second.
    const offset: number = start - time;
    for (let k: number = 0; k < n; ++k)
      for (let j: number = n - 1; j >= k; --j)
        moved[j] = moved[j]! + offset * moved[j + 1]!;
    for (let k: number = 0; k <= n; ++k)
      moved[k] = moved[k]! * (end - start) ** k;
    return moved;
  };
}

/** Read the coefficient of one Bernstein basis function from unit powers. */
function bernstein(powers: readonly number[], degree: number, i: number): number {
  let result: number = 0;
  let ratio: number = 1;
  for (let k: number = 0; k <= i; ++k) {
    result += ratio * powers[k]!;
    ratio = (ratio * (i - k)) / (degree - k);
  }
  return result;
}
