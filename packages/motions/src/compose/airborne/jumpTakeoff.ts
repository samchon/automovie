import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { poseBones } from "../../posture/internal/poseBones";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Choose the planted foot leading in the body's own frame for a jump, keeping
 * the left foot on an exact tie in double support.
 * Parameter body: The body whose entered joint pose is read.
 * Returns: The reader, at the displayed joint pose and planted feet, of the only
 * planted foot, or the ankle further along root-local +Z in double support; the
 * caller has admitted at least one planted foot.
 */
export function prepareJumpTakeoff(
  body: IAutoMovieMotionHumanBody,
): (entry: IAutoMovieMotionHumanEntryState) => AutoMovieHumanSide {
  return (entry: IAutoMovieMotionHumanEntryState): AutoMovieHumanSide => {
    const left: boolean = entry.feet.left.planted;
    if (left !== entry.feet.right.planted) return left ? "left" : "right";
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      { ...entry.pose, root: null },
      HUMAN_BONES_FEET,
    );
    return bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition.z >=
      bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition.z
      ? "left"
      : "right";
  };
}
