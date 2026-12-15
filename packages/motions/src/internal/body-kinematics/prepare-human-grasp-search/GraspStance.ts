import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/** Fit a candidate at one immutable posture with world-space goals. */
export type GraspStance = (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => IAutoMovieMotionHumanResolveHumanPosture.ISeeded;
