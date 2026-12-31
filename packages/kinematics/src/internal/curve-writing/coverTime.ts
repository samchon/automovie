import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { unrollCurve } from "../staged-motion/unrollCurve";
import { chainCurves } from "./chainCurves";
import { cutCurve } from "./cutCurve";
import { standCurve } from "./standCurve";

/** Write a curve over exactly these seconds. Where it has no piece it keeps the number of its nearest end. */
export function coverTime(
  curve: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagedCurve {
  const whole: IAutoMovieStagedCurve = unrollCurve(curve, { start, end });
  const [first, last]: readonly [number, number] = [
    whole.times[0]!,
    whole.times.at(-1)!,
  ];
  const { valuesAt } = coverTime;
  if (end <= first)
    return standCurve(curve.kind, valuesAt(whole, first, "right"), { start, end });
  if (last <= start)
    return standCurve(curve.kind, valuesAt(whole, last, "right"), { start, end });
  return chainCurves([
    ...(start < first ? [standCurve(curve.kind, valuesAt(whole, first, "right"), { start, end: first })] : []),
    cutCurve(whole, Math.max(start, first), Math.min(end, last)),
    ...(last < end ? [standCurve(curve.kind, valuesAt(whole, last, "right"), { start: last, end })] : []),
  ]);
}
export namespace coverTime {
  /** The numbers of a curve at a second. */
  export function valuesAt(
    curve: IAutoMovieStagedCurve,
    second: number,
    side: AutoMovieCompilerSide,
  ): Float64Array {
    const values: Float64Array = new Float64Array(curve.width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      values,
    );
    return values;
  }
}
