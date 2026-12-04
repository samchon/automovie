
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmTargetFromWrist } from "../../../compose/internal/prepareHumanArmTargetFromWrist";

/*
 * Prepare the merge of a grip's exact wrist and prepared bend into a posture.
 */
export function prepareWardrobeGripGoal(
  side: AutoMovieHumanSide,
  site: IAutoMovieVector3,
): (
  posture: IAutoMovieMotionHumanPosture,
  point: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
  bend: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  const target: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(site);
  return (
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    rotation: IAutoMovieRigidTransform["rotation"],
    bend: IAutoMovieVector3,
  ): IAutoMovieMotionHumanPosture => {
    const goal: ReturnType<typeof target> = target({ point, rotation }, bend);
    return {
      ...posture,
      limbs: {
        ...posture.limbs,
        ...(side === "left" ? { leftArm: goal } : { rightArm: goal }),
      },
    };
  };
}
