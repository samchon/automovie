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
 * A forearm's overshoot (`overshoot`) with the arm at given joint angles in a
 * pose.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter others: Another body's placed colliders in the arm's way; none when
 * absent.
 * Returns: The reader of the degrees at a pose, whose trunk, legs and other
 * arm are read where it puts them, the arm's joint angles, which replace the
 * pose's, and what each of the two readings may keep, degrees (`IBaseline`),
 * none when absent; 0 when the forearm clears the trunk, the thighs, the
 * other arm and the others, and no segment of the arm lies deeper in the
 * body than at rest or in the quiet stance, each beyond its baseline.
 */
export function prepareHumanArmClearanceRoom(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
): (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  baseline?: IAutoMovieMotionHumanArmClearance.IBaseline,
) => number {
  const roomTerms: RoomTerms = prepareRoomTerms(body, side, others);
  return (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmClearance.IArm,
    baseline: IAutoMovieMotionHumanArmClearance.IBaseline = NONE,
  ): number => {
    const terms: IAutoMovieMotionHumanArmClearance.IBaseline = roomTerms(
      pose,
      arm,
      baseline,
    );
    return Math.max(0, terms.forearm, terms.segments);
  };
}
