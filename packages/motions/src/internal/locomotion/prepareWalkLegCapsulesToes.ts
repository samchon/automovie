import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanWalkLegClearance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalkLegCapsulesPrepared } from "./IWalkLegCapsulesPrepared";

/**
 * Place the flat toes joint from the posed ankle and foot rotation.
 * Parameter prepared: The body's leg-collider preparation, for the rest offset.
 * Returns: A fresh world-metre toes origin, the toes flat with the foot, by the
 * posed foot and ankle, world frame.
 */
export function prepareWalkLegCapsulesToes(
  prepared: IWalkLegCapsulesPrepared,
): (leg: IAutoMovieMotionHumanWalkLegClearance.ILeg) => IAutoMovieVector3 {
  const left: IAutoMovieVector3 = prepared.left.toes;
  const right: IAutoMovieVector3 = prepared.right.toes;
  return (leg) =>
    AutoMovieCoreVector3.add(
      leg.ankle,
      AutoMovieCoreQuaternion.rotateVector(
        leg.rotation,
        leg.side === "left" ? left : right,
      ),
    );
}
