import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICurveState } from "./ICurveState";

/**
 * The four numbers of a frame from its forward and upright axes, with their rate from the changes
 * of both.
 *
 * With `e` the three axes, the frame turns by half of the sum of `e × e'`.
 *
 * @param own From the frame's left, upright and forward axes to its own.
 */
export function faceFrame(
  ahead: IAutoMovieVector3,
  change: IAutoMovieVector3,
  upright: IAutoMovieVector3,
  uprightChange: IAutoMovieVector3,
  own: IAutoMovieQuaternion,
): ICurveState {
  const V = AutoMovieGeometryVector3;
  const Q = AutoMovieGeometryQuaternion;
  const left: IAutoMovieVector3 = V.cross(upright, ahead);
  const leftChange: IAutoMovieVector3 = V.add(
    V.cross(uprightChange, ahead),
    V.cross(upright, change),
  );
  const turning: IAutoMovieVector3 = V.scale(
    V.add(
      V.add(V.cross(left, leftChange), V.cross(upright, uprightChange)),
      V.cross(ahead, change),
    ),
    1 / 2,
  );
  const turn: IAutoMovieQuaternion = Q.multiply(
    AutoMovieGeometryMath.quaternionFromBasis(left, upright, ahead),
    own,
  );
  const rate: IAutoMovieQuaternion = Q.multiply(
    { ...AutoMovieGeometryVector3.scale(turning, 1 / 2), w: 0 },
    turn,
  );
  return {
    value: [turn.x, turn.y, turn.z, turn.w],
    rate: [rate.x, rate.y, rate.z, rate.w],
  };
}
