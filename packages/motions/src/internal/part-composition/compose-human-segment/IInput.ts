import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A live input of a motion.
 */
export interface IInput {
  /** Whether its frame lies on the body itself. */
  own: boolean;

  /**
   * Its frame, read at a second of its action on the body's posture so far when
   * it is its own.
   */
  sample: (
    t: number,
    before?: (t: number) => IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionFrameSample;
}
