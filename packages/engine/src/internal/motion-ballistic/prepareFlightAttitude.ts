import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";

/** Keep attitude setup outside the flight's time reader. */
export function prepareFlightAttitude(
  moved: (t: number) => AutoMovieEngineMotionBallistic.IState,
  rotation: IAutoMovieQuaternion | undefined,
  axis: IAutoMovieVector3,
  rate: number,
): (t: number) => AutoMovieEngineMotionBallistic.IFlightLegState {
  if (rotation === undefined) return moved;
  if (rate === 0)
    return (t: number): AutoMovieEngineMotionBallistic.IFlightLegState => ({
      ...moved(t),
      rotation: { ...rotation },
      angularVelocity: { x: 0, y: 0, z: 0 },
    });
  // Bullet d3afe761, btTransformUtil.h, uses the Grassia exponential.
  // Here the authored axis is body-local, so the increment follows q0.
  const turned: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const angularVelocity: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(
      rotation,
      AutoMovieEngineVector3.scale(axis, rate * DEG2RAD),
    );
  return (t: number): AutoMovieEngineMotionBallistic.IFlightLegState => ({
    ...moved(t),
    rotation:
      t === 0
        ? { ...rotation }
        : AutoMovieEngineQuaternion.multiply(rotation, turned(rate * t)),
    angularVelocity: { ...angularVelocity },
  });
}
