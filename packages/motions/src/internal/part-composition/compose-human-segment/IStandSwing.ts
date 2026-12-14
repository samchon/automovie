import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/** A step that continues through the transition into a quiet stance. */
export interface IStandSwing {
  /** An overlay that drives this leg owns it for the overlay's interval. */
  limb: "leftLeg" | "rightLeg";

  /** Write the toes and give the ankle goal for the final limb fit. */
  read(
    t: number,
    pose: IAutoMoviePose,
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieHumanLimbGoal;
}
