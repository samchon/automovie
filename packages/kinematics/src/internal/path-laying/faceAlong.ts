import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFacing } from "./IFacing";
import type { IFollower } from "./IFollower";

/** Share of the greatest speed of a piece below which the way rests. */
const RESTING = 1e-9;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The attitude with its forward axis along a way and its upright axis nearest to the up
 * direction, with its rate from the bend of the way.
 *
 * Where the way rests its direction is that in which it leaves, or in which it has come.
 *
 * @param seconds Parameter since the begin of the piece.
 * @returns `null` when the way runs along its up direction, so that none is nearest to it.
 */
export function faceAlong(
  way: IAutoMovieStagedCurve,
  piece: number,
  seconds: number,
  side: AutoMovieCompilerSide,
  { own, backward, least }: IFollower,
): IFacing | null {
  const V = AutoMovieGeometryVector3;
  const { cubicAcceleration, cubicRate } = AutoMovieGeometryCubicPieceOperations;
  const length: number = way.times[piece + 1]! - way.times[piece]!;
  const read = (one: (c: number) => number): IAutoMovieVector3 => ({ x: one(0), y: one(1), z: one(2) });
  const speed: IAutoMovieVector3 = read((c) => cubicRate(way.coefficients, 4 * (3 * piece + c), seconds));
  const bend: IAutoMovieVector3 = read((c) => cubicAcceleration(way.coefficients, 4 * (3 * piece + c), seconds));
  const third: IAutoMovieVector3 = read((c) => 6 * way.coefficients[4 * (3 * piece + c) + 3]!);
  const size: number = V.length(speed) + V.length(bend) * length + V.length(third) * length * length;
  const rests: boolean = V.length(speed) <= RESTING * size;
  const leaving: IAutoMovieVector3 = V.length(bend) * length > RESTING * size ? V.scale(bend, side === "right" ? 1 : -1) : third;
  const sign: number = backward(way.times[piece]! + length / 2) ? -1 : 1;
  const ahead: IAutoMovieVector3 = V.scale(V.normalize(rests ? leaving : speed), sign);

  const level: IAutoMovieVector3 = V.cross(UP, ahead);
  const width: number = V.length(level);
  if (width < least) return null;
  const left: IAutoMovieVector3 = V.scale(level, 1 / width);
  const upright: IAutoMovieVector3 = V.cross(ahead, left);
  const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryMath.quaternionFromBasis(left, upright, ahead),
    own,
  );
  const list = ({ x, y, z, w }: IAutoMovieQuaternion): readonly number[] => [x, y, z, w];
  if (rests) return { turn: list(turn), rate: null };

  /** The part of a change that turns a unit vector. */
  const across = (change: IAutoMovieVector3, unit: IAutoMovieVector3): IAutoMovieVector3 =>
    V.subtract(change, V.scale(unit, V.dot(unit, change)));
  const aheadChange: IAutoMovieVector3 = V.scale(across(V.scale(bend, sign), ahead), 1 / V.length(speed));
  const leftChange: IAutoMovieVector3 = V.scale(across(V.cross(UP, aheadChange), left), 1 / width);
  const uprightChange: IAutoMovieVector3 = V.add(V.cross(aheadChange, left), V.cross(ahead, leftChange));
  const turning: IAutoMovieVector3 = V.scale(
    V.add(V.add(V.cross(left, leftChange), V.cross(upright, uprightChange)), V.cross(ahead, aheadChange)),
    1 / 2,
  );
  const rate: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply({ ...V.scale(turning, 1 / 2), w: 0 }, turn);
  return { turn: list(turn), rate: list(rate) };
}
