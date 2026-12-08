import type {
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

/** One keyed stance of a mat exercise's repetition. */
export interface IMatKey {
  /** The event, suffixed with the one-based repetition. */
  name: string;

  /** The parts bearing in the key. */
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[];

  /** The posture the key stays nearest. */
  prefer: IAutoMovieMotionHumanLieDown.IPose;

  /** The parts let go in the key; none when absent. */
  free?: readonly IAutoMovieMotionHumanSupport.Part[];

  /** Seconds of the move into the key; the mat's one second when absent. */
  seconds?: number;

  /** Whether the occurrence's hold follows the key. */
  top?: boolean;
}
