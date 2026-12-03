import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

/** Move a segment's power coefficients onto the subinterval's unit clock. */
export function preparePowerHumanSegment(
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
