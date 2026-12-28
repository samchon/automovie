import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

/**
 * Write a curve that comes again with a piece for each pass of each of its pieces. One that
 * passes once is answered as it came.
 *
 * Its times are the seconds at which a reader of the repeated curve changes the piece, to
 * the last bit.
 *
 * @param during The only seconds at which the answer is read. Passes that lie outside are
 *   then left out. Absent, all are written.
 */
export function unrollCurve(
  curve: IAutoMovieStagedCurve,
  during?: IAutoMovieMotionInterval,
  recent?: unrollCurve.IRecent,
): IAutoMovieStagedCurve {
  const { kind, width, times: own, repeats } = curve;
  if (!repeats) return curve;
  const { count, rise } = repeats;
  const pieces: number = own.length - 1;
  // One pass more on each side, so that rounding of the division leaves none out.
  const passOf = (second: number): number => Math.floor(
    (second - own[0]!) / (own[pieces]! - own[0]!),
  );
  const from: number = during
    ? Math.min(Math.max(passOf(during.start) - 1, 0), count - 1)
    : 0;
  const to: number = during
    ? Math.max(Math.min(passOf(during.end) + 2, count), from + 1)
    : count;
  const short = to - from <= 4;
  const known = short ? recent?.short.get(curve) : recent?.long?.curve === curve ? recent.long : undefined;
  if (known && known.from === from && known.to === to) return known.value;
  const pass = curve.coefficients;
  const times: Float64Array = new Float64Array((to - from) * pieces + 1);
  const coefficients: Float64Array = new Float64Array(
    (to - from) * pass.length,
  );
  for (let number: number = from; number < to; ++number) {
    const first: number = (number - from) * pass.length;
    for (let at: number = 0; at < pass.length; ++at)
      coefficients[first +
        at] =
        at % 4 > 0 ? pass[at]! : pass[at]! + number * rise[(at / 4) % width]!;
    for (let knot: number = 0; knot < pieces; ++knot)
      times[(number -
        from) * pieces +
        knot] =
        AutoMovieGeometryCubicPieceOperations.curveKnotSecond(own, knot, number);
  }
  times[(to -
    from) *
    pieces] =
    AutoMovieGeometryCubicPieceOperations.curveKnotSecond(own, pieces, to - 1);
  const terminal = to === count && curve.terminal
    ? curve.terminal.map((value, axis) => value + (count - 1) * rise[axis]!)
    : undefined;
  const value = { kind, width, times, coefficients, ...(terminal && { terminal }) };
  // Two passes straddling a cut and one guard pass on each side cover neighbouring short spans.
  if (recent) {
    if (short) recent.short.set(curve, { from, to, value });
    else recent.long = { curve, from, to, value };
  }
  return value;
}

export declare namespace unrollCurve {
  /** Share long windows across siblings but retain at most one large expansion per request. */
  export interface IRecent {
    readonly short: Map<IAutoMovieStagedCurve, IWindow>;
    long?: IWindow & { readonly curve: IAutoMovieStagedCurve };
  }
  interface IWindow {
    readonly from: number;
    readonly to: number;
    readonly value: IAutoMovieStagedCurve;
  }
}
