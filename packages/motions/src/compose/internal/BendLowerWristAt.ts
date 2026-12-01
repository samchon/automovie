import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

/*
 * A standing body lowered toward a low target by a strategy, and the trunk
 * pitch that brings the shoulder within reach: the posture transforms the bend
 * law solves its reach and balance on, split from the law so each file holds
 * one responsibility.
 */

/*
 * Wrist placement on the actual lowered bones from this trial.
 */
export type BendLowerWristAt = (
  posture: IAutoMovieMotionHumanPosture,
  read: IAutoMoviePoseResolution.Getter,
) => IAutoMovieVector3;
