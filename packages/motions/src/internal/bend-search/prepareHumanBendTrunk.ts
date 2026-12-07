import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanBendChainTrunkPose } from "../trunk-pose/prepareHumanBendChainTrunkPose";
import { prepareHumanBendTrunkPlaced } from "./prepareHumanBendTrunkPlaced";

/** Prepare the shared posed trunk and profile for an authored bend. */
export function prepareHumanBendTrunk(
  body: IAutoMovieMotionHumanBody,
  profile: boolean = true,
): (
  posture: IAutoMovieMotionHumanBend.ISolve["posture"],
) => IAutoMovieMotionHumanBend.ITrunk {
  const poseOf: ReturnType<typeof prepareHumanBendChainTrunkPose> =
    prepareHumanBendChainTrunkPose(body);
  const trunk = prepareHumanBendTrunkPlaced(body, profile);
  return (posture): IAutoMovieMotionHumanBend.ITrunk => trunk(poseOf(posture));
}
