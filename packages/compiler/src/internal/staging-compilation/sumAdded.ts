import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IAddedLayer } from "./IAddedLayer";

/**
 * Sum up what all additions and draws add to the coordinates of a body at a second, or answer
 * `null` for a body that none of them changes.
 *
 * An addition counts within its own seconds alone. So at its first second it adds nothing as seen
 * from the left, and at its last one nothing as seen from the right. A body exists on one side
 * only at its first and at its last second, and there that side counts for both.
 */
export function sumAdded(
  { pieces, parts }: Pick<IAddedLayer, "pieces" | "parts">,
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): ISum | null {
  const own: IAutoMovieResolvedPieces | undefined = pieces.find(
    (one) => one.body === body,
  );
  if (own === undefined) return null;
  const { start, end }: IAutoMovieMotionInterval = own.interval;
  const seen: AutoMovieCompilerSide = second <= start
    ? "right"
    : second >= end
      ? "left"
      : side;
  const values: Float64Array = new Float64Array(own.still.length);
  const rates: Float64Array = new Float64Array(own.still.length);
  const [value, rate]: readonly [Float64Array, Float64Array] = [
    new Float64Array(1),
    new Float64Array(1),
  ];
  for (const { body: other, coordinate, curve } of parts) {
    const [first, last]: readonly [number, number] = [
      curve.times[0]!,
      curve.times.at(-1)!,
    ];
    const counts: boolean = seen === "left"
      ? first < second && second <= last
      : first <= second && second < last;
    if (other !== body || !counts) continue;
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      seen,
      value,
      rate,
    );
    values[coordinate]! += value[0]!;
    rates[coordinate]! += rate[0]!;
  }
  return { values, rates };
}

/** What is added to each coordinate of a body at one second. */
interface ISum {
  readonly values: Float64Array;

  /** Its change in a second. */
  readonly rates: Float64Array;
}
