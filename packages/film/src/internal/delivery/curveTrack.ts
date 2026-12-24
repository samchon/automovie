import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieExportSource,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Give a curve of a motion as the cubic channel of a file format.
 *
 * A piece with the coefficients `k0` to `k3` and the length `T` leaves its first
 * key with the rate `k1` and reaches the next one with `k1 + 2 k2 T + 3 k3 T^2`,
 * which are the two tangents of a cubic Hermite spline, so nothing is fitted. The
 * passes of a curve that comes again are written out, because the format has no
 * form for a repeat.
 *
 * @reference glTF f6925ecaa292418b810369de31949e898e81a467,
 *   specification/2.0/Specification.adoc, "Cubic Spline Interpolation", lines 3463
 *   to 3499. It multiplies both tangents by the length of the piece itself, so
 *   they are given per second.
 * @param interval Seconds of the motion that the clip covers. The clip begins at 0.
 * @returns Keys, rates and values over the clip. The curve keeps its first value
 *   before its first key and its last value after its last one.
 */
export function curveTrack(
  curve: IAutoMovieStagedCurve,
  interval: IAutoMovieMotionInterval,
): Pick<IAutoMovieExportSource.IChannel, "times"> & {
  readonly derivative: NonNullable<IAutoMovieExportSource.IChannel["derivative"]>;
  readonly read: (seconds: number, side?: "before" | "after") => Float64Array;
} {
  const { width, times, repeats } = curve;
  const { curveKnotSecond, readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  // Adding the start back to a key can miss the knot by a rounding and read its other side.
  const seconds: Map<number, number> = new Map([
    [0, interval.start],
    [interval.end - interval.start, interval.end],
  ]);
  for (let pass: number = 0; pass < (repeats?.count ?? 1); ++pass)
    for (let knot: number = 0; knot < times.length; ++knot) {
      const second: number = curveKnotSecond(times, knot, pass);
      if (second > interval.start && second < interval.end)
        seconds.set(second - interval.start, second);
    }
  function evaluate(
    at: number,
    side: "before" | "after",
  ): { values: Float64Array; rates: Float64Array } {
    const values: Float64Array = new Float64Array(width);
    const rates: Float64Array = new Float64Array(width);
    readStagedCurve(
      curve,
      seconds.get(at) ?? interval.start + at,
      side === "before" ? "left" : "right",
      values,
      rates,
    );
    return { values, rates };
  }
  return {
    times: [...seconds.keys()].sort((a: number, b: number): number => a - b),
    derivative: (at, side): Float64Array => evaluate(at, side).rates,
    read: (at, side = "after"): Float64Array => evaluate(at, side).values,
  };
}
