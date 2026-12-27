import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAimFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { shortestTurn } from "./shortestTurn";
import { turnBetween } from "./turnBetween";

/**
 * Tell how many whole turns an attitude makes beside the shortest one between its ends.
 *
 * Both ends alone do not tell it. The four numbers of an attitude keep their sign within a
 * piece, so the turn between two of its seconds is known up to a full circle. These turns are
 * added up, and the sum names the axis and the count.
 *
 * @param attitude Its curve or consecutive curves, whose sign may change where two pieces meet.
 * @param interval Seconds within the curve.
 * @returns The turns, with the axis in the axes of the curve, or `null` when the shortest one
 *   is what it makes.
 */
export function turnsOver(
  attitude: IAutoMovieStagedCurve | readonly IAutoMovieStagedCurve[],
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagingAimFrame.ITurns | null {
  let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let first: IAutoMovieQuaternion | null = null;
  let last: IAutoMovieQuaternion | null = null;
  if (start < end) {
    const { locateCurvePiece } = AutoMovieGeometryCubicPieceOperations;
    for (const curve of "times" in attitude ? [attitude] : attitude) {
      const { times, repeats } = curve;
      const count: number = repeats?.count ?? 1;
      const left = locateCurvePiece(times, start, "right", count);
      const right = locateCurvePiece(times, end, "left", count);
      const begin: number = times[left.piece]! + left.seconds;
      const finish: number = times[right.piece]! + right.seconds;
      if (left.pass === right.pass) {
        accumulate(curve, begin, finish, 1);
        continue;
      }
      accumulate(curve, begin, times.at(-1)!, 1);
      // An attitude has zero rise. Each complete interior pass contributes
      // the same turn, even if its quaternion changes sign at the seam.
      const middle: number = right.pass - left.pass - 1;
      if (middle > 0) accumulate(curve, times[0]!, times.at(-1)!, middle);
      accumulate(curve, times[0]!, finish, 1);
    }
  }
  if (first === null || last === null) return null;
  const size: number = AutoMovieGeometryVector3.length(sum);
  // Detect overflow in the accumulated turn before normalizing its axis.
  if (size > Math.PI && size < Infinity) {
    const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      sum,
      1 / size,
    );
    const short: IAutoMovieVector3 = shortestTurn(first, last);
    const count: number = Math.round(
      (size - AutoMovieGeometryVector3.dot(short, axis)) / (2 * Math.PI),
    );
    if (count > 0) return { axis, count };
  }
  return null;

  function accumulate(
    curve: IAutoMovieStagedCurve,
    start: number,
    end: number,
    copies: number,
  ): void {
    const { times, coefficients } = curve;
    const readAt = (piece: number, second: number): IAutoMovieQuaternion => {
      const [x, y, z, w] = [0, 1, 2, 3].map((component) =>
        AutoMovieGeometryCubicPieceOperations.cubicValue(
          coefficients,
          16 * piece + 4 * component,
          second - times[piece]!,
        ),
      ) as [number, number, number, number];
      return AutoMovieGeometryQuaternion.normalize({ x, y, z, w });
    };

    for (let piece: number = 0; piece < times.length - 1; ++piece) {
      const [from, to]: readonly [number, number] = [
        Math.max(start, times[piece]!),
        Math.min(end, times[piece + 1]!),
      ];
      const duration: number = to - from;
      // Subtracting opposite knot times can overflow before subdivision.
      if (duration > 0 && duration < Infinity) {
        let before: IAutoMovieQuaternion = readAt(piece, from);
        first ??= before;
        for (let part: number = 1; part <= PARTS; ++part) {
          last =
            readAt(piece, part === PARTS ? to : from + (part / PARTS) * duration);
          sum =
            AutoMovieGeometryVector3.add(sum, AutoMovieGeometryVector3.scale(turnBetween(before, last), copies));
          before = last;
        }
      }
    }
  }
}

/** Parts of one piece whose turns are added up. A turn about one axis needs a single one. */
const PARTS: number = 8;
