import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IMirrorTold as IHumanArmTrajectoryMirrorTold } from "../human-arm-trajectory/IMirrorTold";

/**
 * An unadmitted solve's refusal, and the solution a `duration` refusal was
 * reached at.
 */
export interface IHumanArmTrajectoryStretchRefusal {
  refusal: AutoMovieMotionHumanRefusal;
  state?: IHumanArmTrajectoryMirrorTold["state"];
}
