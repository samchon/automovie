import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMoviePose,
} from "@automovie/interface";

/**
 * The reader of both of an arm's room terms.
 */
export type RoomTerms = (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  baseline: IAutoMovieMotionHumanArmClearance.IBaseline,
) => IAutoMovieMotionHumanArmClearance.IBaseline;
