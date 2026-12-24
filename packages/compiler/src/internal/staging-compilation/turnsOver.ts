import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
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

/** Parts of one piece whose turns are added up. A turn about one axis needs a single one. */
const PARTS: number = 8;

/**
 * Tell how many whole turns an attitude makes beside the shortest one between its ends.
 *
 * Both ends alone do not tell it. The four numbers of an attitude keep their sign within a
 * piece, so the turn between two of its seconds is known up to a full circle. These turns are
 * added up, and the sum names the axis and the count.
 *
 * @param attitude Its curve, whose sign may change where two pieces meet.
 * @param interval Seconds within the curve.
 * @returns The turns, with the axis in the axes of the curve, or `null` when the shortest one
 *   is what it makes.
 */
export function turnsOver(
  attitude: IAutoMovieStagedCurve,
  { start, end }: IAutoMovieMotionInterval,
): IAutoMovieStagingAimFrame.ITurns | null {
  const { times, coefficients } = attitude;
  const readAt = (piece: number, second: number): IAutoMovieQuaternion => {
    const [x, y, z, w] = [0, 1, 2, 3].map((component) =>
      AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 16 * piece + 4 * component, second - times[piece]!),
    ) as [number, number, number, number];
    return AutoMovieGeometryQuaternion.normalize({ x, y, z, w });
  };

  let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let first: IAutoMovieQuaternion | null = null;
  let last: IAutoMovieQuaternion | null = null;
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const [from, to]: readonly [number, number] = [Math.max(start, times[piece]!), Math.min(end, times[piece + 1]!)];
    if (to <= from) continue;
    let before: IAutoMovieQuaternion = readAt(piece, from);
    first ??= before;
    for (let part: number = 1; part <= PARTS; ++part) {
      last = readAt(piece, part === PARTS ? to : from + (part / PARTS) * (to - from));
      sum = AutoMovieGeometryVector3.add(sum, turnBetween(before, last));
      before = last;
    }
  }
  const size: number = AutoMovieGeometryVector3.length(sum);
  if (first === null || last === null || size <= Math.PI) return null;
  const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(sum, 1 / size);
  const isFar: boolean = AutoMovieGeometryQuaternion.dot(first, last) < 0;
  const short: IAutoMovieVector3 = turnBetween(first, isFar ? { x: -last.x, y: -last.y, z: -last.z, w: -last.w } : last);
  const count: number = Math.round((size - AutoMovieGeometryVector3.dot(short, axis)) / (2 * Math.PI));
  return count === 0 ? null : { axis, count };
}

/** The turn from one attitude to another one, radians, up to a full circle by their signs. */
function turnBetween(from: IAutoMovieQuaternion, to: IAutoMovieQuaternion): IAutoMovieVector3 {
  const { x, y, z, w }: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(to, AutoMovieGeometryQuaternion.inverse(from));
  const size: number = AutoMovieGeometryVector3.length({ x, y, z });
  return size === 0 ? { x: 0, y: 0, z: 0 } : AutoMovieGeometryVector3.scale({ x, y, z }, (2 * AutoMovieGeometryMath.atan2(size, w)) / size);
}
