import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMovingFrame } from "./IMovingFrame";
import type { ISpin } from "./ISpin";
import type { ISpinSpread } from "./ISpinSpread";
import { spreadTurn } from "./spreadTurn";

const SAME: ISpinSpread = { angle: 0, turning: 0, turningRate: 0 };

/** Turn a moving frame about its own origin, by a turn that has rates of its own. */
export function turnMoving(
  frame: IMovingFrame,
  spin: ISpin,
): IMovingFrame {
  const { rotation, turning, turningRate } = spin;
  const { add, cross } = AutoMovieGeometryVector3;
  const { multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
  const [w, a]: readonly IAutoMovieVector3[] = [turning, turningRate].map(
    (one) => rotateVector(frame.rotation, one),
  );
  return {
    ...frame,
    rotation: normalize(multiply(frame.rotation, rotation)),
    turning: add(frame.turning, w!),
    turningRate: add(add(frame.turningRate, cross(frame.turning, w!)), a!),
    ...(frame.spread && { spread: spreadTurn(frame, frame.spread, spin, spin.spread ?? SAME) }),
  };
}
