import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import type { Context as AquaticPostureContext } from "./Context";

/**
 * The arm a posture shows from its own joints, without the arm goals it
 * writes: where a traced arm (`trajectoryArmGoal`) starts when the law's own key
 * holds it at the trajectory's start.
 */
export function prepareRest(
  body: AquaticPostureContext["body"],
  posture: IAutoMovieMotionHumanPosture,
): (side: AutoMovieHumanSide) => IAutoMovieMotionHumanArmAngles.IAngles {
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  if (posture.limbs.leftLeg !== undefined)
    limbs.leftLeg = posture.limbs.leftLeg;
  if (posture.limbs.rightLeg !== undefined)
    limbs.rightLeg = posture.limbs.rightLeg;
  const pose: IAutoMoviePose = prepareResolveHumanPosture(body)({
    ...posture,
    limbs,
  }).pose;
  const angles: Record<
    AutoMovieHumanSide,
    ReturnType<typeof prepareHumanArmAnglesAngles>
  > = {
    left: prepareHumanArmAnglesAngles("left"),
    right: prepareHumanArmAnglesAngles("right"),
  };
  return (side: AutoMovieHumanSide): IAutoMovieMotionHumanArmAngles.IAngles =>
    angles[side](pose);
}
