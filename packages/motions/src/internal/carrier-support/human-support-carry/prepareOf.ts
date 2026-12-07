import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { yawOf } from "./yawOf";

/**
 * The carry from a start to a second of a support whose frame a function
 * gives. A carried rider's travel is the support's, so a ride takes no pace or
 * skill of its own: the vehicle or animal owns the clock, and only the rider's
 * own free limbs and stance follow the laws that perform them.
 * Parameter origin: The support's world frame at the film second the posture
 * was planned at.
 * Parameter frame: The support's world frame at a film second.
 * Returns: A reader of the carry to a film second, taking the frame already
 * read at that second when its caller holds it.
 */
export function prepareOf(
  origin: IAutoMovieRigidTransform,
  frame: (t: number) => IAutoMovieRigidTransform,
): (
  t: number,
  read?: IAutoMovieRigidTransform,
) => IAutoMovieMotionHumanSupportCarry.ICarry {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    origin.rotation,
  );
  return (
    t: number,
    read?: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanSupportCarry.ICarry => {
    const current: IAutoMovieRigidTransform = read ?? frame(t);
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(current.rotation, inverse),
    );
    return {
      point: (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          current.position,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(p, origin.position),
          ),
        ),
      turn,
      yaw: yawOf(turn),
    };
  };
}
