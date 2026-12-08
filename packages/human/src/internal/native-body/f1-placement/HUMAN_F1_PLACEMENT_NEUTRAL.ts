import type { AutoMovieMatrix3Tuple } from "@automovie/interface";

import { HUMAN_F1_NEUTRAL_POSE_POLICY } from "../f1/HUMAN_F1_NEUTRAL_POSE_POLICY";
import { createHumanNeutralPose } from "../placement/createHumanNeutralPose";

const F1_NEUTRAL_POSE: (name: string) => AutoMovieMatrix3Tuple | undefined =
  createHumanNeutralPose(HUMAN_F1_NEUTRAL_POSE_POLICY);

/**
 * Neutral-0 skin-build pose callback for F1 (`createHumanNeutralPose` bound to
 * `HUMAN_F1_NEUTRAL_POSE_POLICY`).
 */
export function HUMAN_F1_PLACEMENT_NEUTRAL(
  name: string,
): AutoMovieMatrix3Tuple | undefined {
  return F1_NEUTRAL_POSE(name);
}
