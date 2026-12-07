import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The elbow's hint at a sample: the posture beneath, the stroke's progress
 * and the wrist the hand takes there.
 */
export type Bend = (
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
  wrist: IAutoMovieVector3,
) => IAutoMovieVector3;
