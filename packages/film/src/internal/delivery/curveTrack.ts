import type { IAutoMovieExportSource, IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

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
  const { width, times, coefficients, repeats } = curve;
  const pieces: number = times.length - 1;
  const first: number = times[0]!;
  const period: number = times[pieces]! - first;
  const passes: number = repeats?.count ?? 1;
  const end: number = first + passes * period;
  function evaluate(seconds: number, side: "before" | "after", rate: boolean): Float64Array {
    const at: number = interval.start + seconds;
    const row: Float64Array = new Float64Array(width);
    // Outside its keys the curve rests, and at an end it rests on the outer side.
    const outer: boolean = at < first || at > end || (at === first && side === "before") || (at === end && side === "after");
    if (rate && outer) return row;
    const second: number = Math.min(Math.max(at, first), end);
    let pass: number = Math.min(Math.floor((second - first) / period), passes - 1);
    if (side === "before" && pass > 0 && second === first + pass * period) --pass;
    const local: number = second - pass * period;
    let piece: number = 0;
    while (piece < pieces - 1 && (side === "before" ? times[piece + 1]! < local : times[piece + 1]! <= local)) ++piece;
    const u: number = local - times[piece]!;
    for (let c: number = 0; c < width; ++c) {
      const [k0, k1, k2, k3]: Float64Array = coefficients.subarray(4 * (width * piece + c), 4 * (width * piece + c) + 4);
      row[c] = rate ? k1! + u * (2 * k2! + 3 * u * k3!) :
        k0! + (repeats ? pass * repeats.rise[c]! : 0) + u * (k1! + u * (k2! + u * k3!));
    }
    return row;
  }
  const keys: Set<number> = new Set([0, interval.end - interval.start]);
  for (let pass: number = 0; pass < passes; ++pass)
    for (const time of times) {
      const second: number = time + pass * period;
      if (second > interval.start && second < interval.end) keys.add(second - interval.start);
    }
  return {
    times: [...keys].sort((a: number, b: number): number => a - b),
    derivative: (seconds, side): Float64Array => evaluate(seconds, side, true),
    read: (seconds, side = "after"): Float64Array => evaluate(seconds, side, false),
  };
}
