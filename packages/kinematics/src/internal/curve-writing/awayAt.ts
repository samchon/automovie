import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * How far a curve is at a second from the one that goes on from there, in value and in rate.
 *
 * Both may be one curve that breaks at the second. An attitude and its opposite are one, so the
 * nearer one counts.
 *
 * @param side Side of the second on which the other curve is read. On the left of it, a jump that this
 *   curve states there itself is no difference between both.
 */
export function awayAt(
  before: IAutoMovieStagedCurve,
  behind: IAutoMovieStagedCurve,
  second: number,
  side: "left" | "right" = "right",
): IAway {
  const [value, rate, other, goes] = [0, 1, 2, 3].map(
    () => new Float64Array(before.width),
  ) as [Float64Array, Float64Array, Float64Array, Float64Array];
  const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  readStagedCurve(before, second, "left", value, rate);
  readStagedCurve(behind, second, side, other, goes);
  const sign: number =
    before.kind === "attitude" &&
    value.reduce((sum, one, at) => sum + one * other[at]!, 0) < 0
      ? -1
      : 1;
  return {
    left: value.map((one) => sign * one),
    right: other,
    values: value.map((one, at) => sign * one - other[at]!),
    rates: rate.map((one, at) => sign * one - goes[at]!),
  };
}

/** Where two curves are at the second at which one follows the other. */
interface IAway {
  /** Where the first one has come to. */
  readonly left: Float64Array;

  /** Where the second one is on the side on which it was read. */
  readonly right: Float64Array;

  /** What the first one has more than the second one. */
  readonly values: Float64Array;

  /** The change of that in a second. */
  readonly rates: Float64Array;
}
