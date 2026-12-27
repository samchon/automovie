import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "../frame-moving/IMoving";
import type { IFrameShift } from "./IFrameShift";

const ZERO: IFrameShift.IChanging = {
  value: { x: 0, y: 0, z: 0 },
  rate: { x: 0, y: 0, z: 0 },
};

/**
 * Move a frame by the sum of some shifts and turn it about its own origin by the sum of some
 * turns, with the velocity that it then has.
 *
 * The turns are added as rotation vectors in the world, so their order does not matter.
 */
export function shiftFrame(
  own: IMoving,
  shifts: readonly IFrameShift[],
): IMoving {
  const { add } = AutoMovieGeometryVector3;
  const sum = (of: "move" | "turn"): IFrameShift.IChanging =>
    shifts
      .map((one) => carry(one.axes, one[of]))
      .reduce((all, one) => ({ value: add(all.value, one.value), rate: add(all.rate, one.rate) }), ZERO);
  const [move, turn]: readonly [IFrameShift.IChanging, IFrameShift.IChanging] = [
    sum("move"),
    sum("turn"),
  ];

  const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    turn.value,
    AutoMovieGeometryMath.radians(1),
  );
  const numbers: Float64Array = new Float64Array(4);
  AutoMovieGeometryRotationVectorOperations.turnOfVector(x, y, z, numbers, 0);
  const rotation: IAutoMovieQuaternion = {
    x: numbers[0]!,
    y: numbers[1]!,
    z: numbers[2]!,
    w: numbers[3]!,
  };
  // A rotation vector that changes its direction turns otherwise than its rate says.
  const speeds: Float64Array = new Float64Array(9);
  AutoMovieGeometryRotationVectorOperations.leftJacobianOfTurn(
    x,
    y,
    z,
    numbers,
    0,
    speeds,
    0,
  );
  const about = (row: number): number =>
    speeds[3 *
      row]! * turn.rate.x +
      speeds[3 * row +
      1]! * turn.rate.y +
      speeds[3 * row +
      2]! * turn.rate.z;
  return {
    at: {
      position: add(own.at.position, move.value),
      rotation: AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(rotation, own.at.rotation),
      ),
    },
    velocity: {
      linear: add(own.velocity.linear, move.rate),
      angular: add(
        { x: about(0), y: about(1), z: about(2) },
        AutoMovieGeometryQuaternion.rotateVector(rotation, own.velocity.angular),
      ),
    },
  };
}

/** See a vector in the world that is stated in axes that turn. */
function carry(
  { at: { rotation }, velocity: { angular } }: IMoving,
  { value, rate }: IFrameShift.IChanging,
): IFrameShift.IChanging {
  const there: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    value,
  );
  const swing: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.cross(angular, there),
    AutoMovieGeometryMath.radians(1),
  );
  return {
    value: there,
    rate: AutoMovieGeometryVector3.add(
      AutoMovieGeometryQuaternion.rotateVector(rotation, rate),
      swing,
    ),
  };
}
