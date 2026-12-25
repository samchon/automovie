import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { ILengthTable } from "./ILengthTable";

/**
 * The seconds at which a movement over a length passes from one piece of the way to the
 * next, between its begin and its end.
 *
 * @param law Four coefficients of the length over the seconds, which never falls.
 */
export function knotSeconds(
  { lengths, pieces }: ILengthTable,
  law: Float64Array,
  duration: number,
): readonly number[] {
  const { cubicValue }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
  const seconds: number[] = [0];
  const end: number = cubicValue(law, 0, duration);
  for (let part: number = 1; part < pieces.length; ++part) {
    if (
      pieces[part] === pieces[part -
      1] ||
      lengths[part] <= law[0] ||
      lengths[part] >= end
    )
      continue;
    const second: number = AutoMovieGeometryMath.bracketedBisection(
      (at: number): boolean => cubicValue(law, 0, at) < lengths[part],
      0,
      duration,
      duration * SECOND_TOLERANCE,
    );
    const near: number = duration * SECOND_TOLERANCE;
    if (second > seconds[seconds.length -
      1] + near && second < duration - near)
      seconds.push(second);
  }
  seconds.push(duration);
  return seconds;
}

/** Width to which a second is found, a share of the time. */
const SECOND_TOLERANCE = 1e-13;
