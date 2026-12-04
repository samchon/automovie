import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { HumanArmTrajectory } from "../../../posture/internal/HumanArmTrajectory";

/**
 * An unadmitted solve's refusal, and the solution a `duration` refusal was
 * reached at.
 */
export interface IHumanArmTrajectoryStretchRefusal {
  refusal: AutoMovieMotionHumanRefusal;
  state?: HumanArmTrajectory.IMirrorTold["state"];
}
