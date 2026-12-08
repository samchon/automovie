import { HUMAN_F1_PLACEMENT_ARTICULATED } from "../f1-placement/HUMAN_F1_PLACEMENT_ARTICULATED";
import { HUMAN_F1_PLACEMENT_BOUND } from "../f1-placement/HUMAN_F1_PLACEMENT_BOUND";
import type { IHumanNeutralPosePolicy } from "../placement/IHumanNeutralPosePolicy";

/**
 * Pure F1 Neutral-0 skin-build joint partition policy (`Source`: Neutral-0
 * convention; `Own` / `ESTIMATE` bind-deferred joint set matching F1's port
 * and split topology).
 */
export const HUMAN_F1_NEUTRAL_POSE_POLICY: IHumanNeutralPosePolicy = {
  articulated: HUMAN_F1_PLACEMENT_ARTICULATED,
  bound: HUMAN_F1_PLACEMENT_BOUND,
};
