import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
} from "@automovie/interface";

import { NONE } from "./NONE";
import type { RoomTerms } from "./RoomTerms";
import { prepareRoomTerms } from "./prepareRoomTerms";

/**
 * Read both independent zero-allowance baselines on the same actual arm.
 */
export function prepareHumanArmClearanceBaseline(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
): (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
) => IAutoMovieMotionHumanArmClearance.IBaseline {
  const roomTerms: RoomTerms = prepareRoomTerms(body, side, others);
  return (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
  ): IAutoMovieMotionHumanArmClearance.IBaseline => {
    const terms: IAutoMovieMotionHumanArmClearance.IBaseline = roomTerms(
      pose,
      arm,
      NONE,
    );
    return {
      forearm: Math.max(0, terms.forearm, terms.segments - Infinity),
      segments: Math.max(0, terms.forearm - Infinity, terms.segments),
    };
  };
}
