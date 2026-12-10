import type { IAutoMovieMotionHumanExercise } from "./IAutoMovieMotionHumanExercise";
import type { IAutoMovieMotionHumanRopeSkip } from "./IAutoMovieMotionHumanRopeSkip";
import type { IAutoMovieMotionHumanRun } from "./IAutoMovieMotionHumanRun";
import type { IAutoMovieMotionHumanStand } from "./IAutoMovieMotionHumanStand";

/**
 * Open parameters of the sportWorkout lexicon family, keyed by each runtime
 * export name.
 */
export interface IAutoMovieMotionHumanLexiconSportWorkoutParams {
  /** The A-skip in place: the knees driven up in turn. */
  aSkip: Omit<IAutoMovieMotionHumanExercise.IParams, "kind">;

  /** Strides: a run at an easy fast pace to the place the composition gives. */
  strides: Omit<IAutoMovieMotionHumanRun.IParams, "pace">;

  /** The mountain pose of yoga: standing still ten seconds (provisional). */
  mountainPose: Omit<IAutoMovieMotionHumanStand.IParams, "hold">;

  /** Skip a rope for a specified cadence and count. */
  ropeSkip: IAutoMovieMotionHumanRopeSkip.IParams;
}
