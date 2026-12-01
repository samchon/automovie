import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A prepared frame target read at an action second, on the acting performer's
 * posture so far when one is given.
 */
export interface IHumanFrameReader {
  /* The frame. */
  at: (
    seconds: number,
    before?: (seconds: number) => IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform;

  /* The frame and its motion. */
  sample: (
    seconds: number,
    before?: (seconds: number) => IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionFrameSample;
}
