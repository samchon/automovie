import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareCarryHumanPosture } from "../body-kinematics/prepareCarryHumanPosture";
import type { ILap } from "./ILap";
import type { Placed } from "./Placed";

/**
 * Prepare the sit's posture carried with the lap from where it starts: the
 * lap's movement brought in by the second the sitter bears on it, and the
 * height correction by the second it is seated. A planted leg stays.
 */
export function preparePlaced(
  start: IAutoMovieRigidTransform,
  entered: number,
  full: number,
): Placed {
  const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const carry = prepareCarryHumanPosture(start);
  return (
    source: IAutoMovieMotionHumanPosture,
    t: number,
    current: ILap,
    correction: number,
  ): IAutoMovieMotionHumanPosture => {
    const weight: number =
      entered <= 0 ? 1 : share(t / entered);
    const now: IAutoMovieRigidTransform = {
      position: AutoMovieCoreVector3.prepareLerp(
        start.position,
        current.frame.position,
      )(weight),
      rotation: AutoMovieCoreQuaternion.prepareSlerp(
        start.rotation,
        current.frame.rotation,
      )(weight),
    };
    const shifted: IAutoMovieMotionHumanPosture = carry(source)(now);
    const { leftLeg, rightLeg } = source.limbs;
    return {
      ...shifted,
      root: {
        ...shifted.root,
        y:
          shifted.root.y +
          correction *
            (full <= 0
              ? 1
              : share(t / full)),
      },
      limbs: {
        ...shifted.limbs,
        ...(leftLeg?.planted === true ? { leftLeg } : {}),
        ...(rightLeg?.planted === true ? { rightLeg } : {}),
      },
    };
  };
}
