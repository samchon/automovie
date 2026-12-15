import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";

/** Keep attitude setup outside the flight's time reader. */
export function prepareFlightAttitude(
  moved: (t: number) => AutoMovieCoreMotionBallistic.IState,
  rotation: IAutoMovieQuaternion | undefined,
  axis: IAutoMovieVector3,
  rate: number,
): (t: number) => AutoMovieCoreMotionBallistic.IFlightLegState {
  if (rotation === undefined) return moved;
  if (rate === 0)
    return (t: number): AutoMovieCoreMotionBallistic.IFlightLegState => ({
      ...moved(t),
      rotation: { ...rotation },
      angularVelocity: { x: 0, y: 0, z: 0 },
    });
  // Bullet d3afe761, btTransformUtil.h, uses the Grassia exponential.
  // Here the authored axis is body-local, so the increment follows q0.
  const turned: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(axis);
  const angularVelocity: IAutoMovieVector3 =
    AutoMovieCoreQuaternion.rotateVector(
      rotation,
      AutoMovieCoreVector3.scale(axis, rate * DEG2RAD),
    );
  return (t: number): AutoMovieCoreMotionBallistic.IFlightLegState => ({
    ...moved(t),
    rotation:
      t === 0
        ? { ...rotation }
        : AutoMovieCoreQuaternion.multiply(rotation, turned(rate * t)),
    angularVelocity: { ...angularVelocity },
  });
}
