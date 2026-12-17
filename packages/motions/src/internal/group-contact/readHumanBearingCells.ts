import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionInterval,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFindPreparedSegment } from "../prepared-track-sampling/prepareFindPreparedSegment";
import { ZERO } from "../reference-frames/ZERO";

/** Read every represented root cell with a nonempty overlap with the window. */
export function readHumanBearingCells(
  curve: IAutoMovieMotionHumanPreparedCurve,
  { start, end }: IAutoMovieMotionInterval,
  offset: number,
): IAutoMovieMotionHumanPreparedPosture.IRigidTranslation | undefined {
  const { times, degree, coefficients, minimumJerk }: IAutoMovieMotionHumanPreparedCurve = curve;
  if (times.length === 1 || end <= times[0]! || times.at(-1)! <= start)
    return { cells: [{ origin: 0, linear: ZERO, quadratic: ZERO }] };
  if (start < times[0]! || times.at(-1)! < end ||
      (times.length !== 2 && minimumJerk !== true))
    return undefined;
  const stride: number = degree + 1;
  const cells: IAutoMovieMotionHumanPreparedPosture.IRigidTranslationCell[] = [];
  const firstIndex: number = prepareFindPreparedSegment(curve)(start);
  for (let i: number = firstIndex; i + 1 < times.length && times[i]! < end; ++i) {
    const cellOffset: number = i * 3 * stride;
    const values: readonly number[] = coefficients.slice(
      cellOffset,
      cellOffset + 3 * stride,
    );
    const origin: number = offset + times[i]!;
    function term(power: number): IAutoMovieVector3 {
      return degree < power
        ? ZERO
        : {
            x: values[power]!,
            y: values[stride + power]!,
            z: values[2 * stride + power]!,
          };
    }
    const linear: IAutoMovieVector3 = term(1);
    const quadratic: IAutoMovieVector3 = term(2);
    if (minimumJerk === true && degree === 5 &&
        AutoMovieCoreVector3.equals(linear, ZERO) && AutoMovieCoreVector3.equals(quadratic, ZERO)) {
      const stop: number = offset + times[i + 1]!;
      if (stop <= origin) return undefined;
      cells.push({
        origin,
        linear,
        quadratic,
        minimumJerk: {
          end: stop,
          position: term(0),
          terms: [term(3), term(4), term(5)],
        },
      });
    } else {
      if (
        times.length !== 2 ||
        values.some((value, index): boolean => index % stride > 2 && value !== 0)
      )
        return undefined;
      cells.push({ origin, linear, quadratic });
    }
  }
  const [first, ...following] = cells;
  return first === undefined ? undefined : { cells: [first, ...following] };
}
