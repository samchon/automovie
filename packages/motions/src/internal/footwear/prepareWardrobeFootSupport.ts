import type {
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanBendTrunkPlaced } from "../bend-search/prepareHumanBendTrunkPlaced";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Read the posed leg profiles the wrist solver treats as obstacles. */
export function prepareWardrobeFootSupport(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanBend.ITrunk {
  const resolved = prepareResolveHumanPosture(body, [
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "leftToes",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
    "rightToes",
  ]);
  const trunk = prepareHumanBendTrunkPlaced(body);
  return (posture): IAutoMovieMotionHumanBend.ITrunk =>
    trunk(resolved(posture).pose);
}
