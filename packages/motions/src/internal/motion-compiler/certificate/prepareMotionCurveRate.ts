import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { preparePowerHumanSegment } from "../../action-preparation/preparePowerHumanSegment";
import { bernstein } from "../../prepared-tracks/bernstein";

/**
 * A curve's greatest speed over a closed span, in its unit per second and never
 * below the true one. A rotation curve's is in radians per second, because the
 * rotation of a vector turns no faster than the vector changes.
 *
 * The bound hpp-core asks of a path, `Path::velocityBound`
 * (`src/path/spline.cc` at commit bc815168ed1b95608acf4d42c659827a5fc79ba0,
 * BSD-2-Clause), from the Bernstein coefficients of the derivative on the span,
 * which enclose it (Farin 2002, "Curves and Surfaces for CAGD", 5th ed.,
 * sections 4.2, 5.3 and 5.8). Both segments count at a key they share.
 */
export function prepareMotionCurveRate(
  curve: IAutoMovieMotionHumanPreparedCurve,
): (start: number, end: number) => number {
  const { times, degree }: IAutoMovieMotionHumanPreparedCurve = curve;
  const count: number = times.length - 1;
  if (degree === 0 || count < 1) return (): number => 0;
  const values: number = curve.width === 4 ? 3 : curve.width;
  const powers: readonly ((
    start: number,
    end: number,
  ) => readonly number[])[][] = Array.from({ length: count }, (_s, segment) =>
    Array.from({ length: values }, (_v, value) =>
      preparePowerHumanSegment(curve, segment, value),
    ),
  );
  const first: (time: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAtOrAfter(
      count,
      (segment: number): number => times[segment + 1]!,
    );
  return (start: number, end: number): number => {
    let greatest: number = 0;
    for (
      let segment: number = first(start);
      segment < count && times[segment]! <= end;
      ++segment
    ) {
      const from: number = Math.max(start, times[segment]!);
      const to: number = Math.min(end, times[segment + 1]!);
      let squared: number = 0;
      for (const read of powers[segment]!) squared += peak(read, from, to) ** 2;
      greatest = Math.max(greatest, Math.sqrt(squared));
    }
    return greatest;
  };

  function peak(
    read: (start: number, end: number) => readonly number[],
    from: number,
    to: number,
  ): number {
    // A unit span leaves an instant's derivative as its first power.
    if (from === to) return Math.abs(read(from, from + 1)[1]!);
    const own: readonly number[] = read(from, to);
    const derivative: number[] = [];
    for (let k: number = 1; k <= degree; ++k)
      derivative.push((k * own[k]!) / (to - from));
    let most: number = 0;
    for (let i: number = 0; i < degree; ++i)
      most = Math.max(most, Math.abs(bernstein(derivative, degree - 1, i)));
    return most;
  }
}
