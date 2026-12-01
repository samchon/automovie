import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import { trajectoryArmGoalBones } from "./trajectoryArmGoalBones";

/*
 * What the base of a traced plan reads.
 */
/*
 * An arm's angles where its trajectory ended, read off the composition.
 * Parameter composed: The composition.
 * Parameter end: The arm's span end, plan seconds.
 * Parameter side: The arm.
 * Returns: The arm's joints there.
 */
export function trajectoryArmGoalBaseEnded(
  composed: IAutoMovieMotionHumanActionPlan,
  end: number,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture["joints"] {
  const joints: IAutoMovieMotionHumanPosture["joints"] =
    composed.posture(end).joints;
  const out: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of trajectoryArmGoalBones(side))
    if (joints[bone] !== undefined) out[bone] = joints[bone];
  return out;
}
