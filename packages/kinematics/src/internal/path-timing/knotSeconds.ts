import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { ILengthTable } from "./ILengthTable";

/**
 * Index the changes of piece once for all cells of a length law. A cell crosses
 * only changes strictly inside its length range. Keep table order even if the
 * lengths fall, since a later cut cannot precede a cut already written.
 *
 * @returns The seconds of the cuts in a cubic cell, including its ends.
 */
export function knotSeconds(
  { lengths, pieces }: ILengthTable,
): (law: Float64Array, duration: number) => readonly number[] {
  const { cubicValue }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
  const changes: number[] = [];
  let ordered: boolean = true;
  let previous = pieces[0];
  for (let part: number = 1; part < pieces.length; ++part) {
    const current = pieces[part];
    if (current === previous) continue;
    previous = current;
    const length: number = lengths[part]!;
    ordered &&= length >= (changes[changes.length - 1] ?? -Infinity);
    changes.push(length);
  }
  return (law, duration) => {
    const seconds: number[] = [0];
    const end: number = cubicValue(law, 0, duration);
    const near: number = duration * SECOND_TOLERANCE;
    let first: number = 0;
    let high: number = changes.length;
    while (ordered && first < high) {
      const middle: number = Math.floor((first + high) / 2);
      if (changes[middle]! <= law[0]!) first = middle + 1;
      else high = middle;
    }
    for (let part: number = first; part < changes.length; ++part) {
      const length: number = changes[part]!;
      if (ordered && length >= end) break;
      if (length <= law[0]! || length >= end) continue;
      const second: number = AutoMovieGeometryMath.bracketedBisection(
        (at: number): boolean => cubicValue(law, 0, at) < length,
        0,
        duration,
        near,
      );
      if (
        second > seconds[seconds.length -
        1]! + near &&
        second < duration - near
      )
        seconds.push(second);
    }
    seconds.push(duration);
    return seconds;
  };
}

/** Width to which a second is found, a share of the time. */
const SECOND_TOLERANCE = 1e-13;
