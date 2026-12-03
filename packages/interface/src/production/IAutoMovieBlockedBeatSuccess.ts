import type { IAutoMovieBlocking } from "../authoring/IAutoMovieBlocking";
import type { IAutoMovieBeatEndState } from "../harness/IAutoMovieBeatEndState";

/** The plan holds together; performance can align to it. */
export interface IAutoMovieBlockedBeatSuccess {
  /** Discriminator. */
  success: true;

  /** The validated plan, the same object the caller passed in. */
  blocking: IAutoMovieBlocking;

  /**
   * The validated initial condition from the prior beat, the same object the
   * caller passed, or `null` when none was supplied, as for a first beat. The
   * performance stage seeds each actor's start position, facing,
   * articulation, gait phase, velocity, plants, and mount from it, so the
   * beat resumes where the previous one actually ended.
   */
  previous: IAutoMovieBeatEndState | null;
}
