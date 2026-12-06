import type { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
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

  /** The film-second intervals its tracks read it in. */
  spans: readonly AutoMovieEngineKeyframeSearch.IInterval[];

  /**
   * Its frame, read at a second of its action on the body's posture so far when
   * it is its own.
   */
  sample: (
    t: number,
    before?: (t: number) => IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionFrameSample;
}
