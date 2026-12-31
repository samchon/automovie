import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { sideWithin } from "../schedule-setting/sideWithin";
import { curveEnd } from "../staged-motion/curveEnd";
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
  let own: IAutoMovieResolvedPieces | undefined;
  for (let i: number = 0; i < pieces.length; ++i) {
    if (pieces[i]!.body === body) {
      own = pieces[i]!;
      break;
    }
  }
  if (own === undefined) return null;
  const seen: AutoMovieCompilerSide = sideWithin(own.interval, second, side);
  const values: Float64Array = new Float64Array(own.still.length);
  const rates: Float64Array = new Float64Array(own.still.length);
  const value: Float64Array = new Float64Array(1);
  const rate: Float64Array = new Float64Array(1);
  for (let i: number = 0; i < parts.length; ++i) {
    const part = parts[i]!;
    if (part.body !== body) continue;
    const { coordinate, curve } = part;
    const first: number = curve.times[0]!;
    const last: number = curveEnd(curve);
    const counts: boolean = seen === "left"
      ? first < second && second <= last
      : first <= second && second < last;
    if (!counts) continue;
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
