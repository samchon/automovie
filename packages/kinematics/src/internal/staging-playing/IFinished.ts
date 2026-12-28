import type {
  IAutoMovieResolvedViolation,
  IAutoMovieStagingHeld,
  IAutoMovieStagingReportRound,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** A movement that legs of a staging have given, with what is to be said about how it came about. */
export interface IFinished {
  /** The movement from the begin of the staging on. */
  readonly movement: AutoMovieKinematicsStepPlaying.IMovement;

  /** What moved by itself. */
  readonly loose: readonly AutoMovieKinematicsLooseStopping.ILooseCourse[];

  /** What stood against a statement where a pose was solved or a mass was moved. */
  readonly held: readonly IAutoMovieStagingHeld[];

  /** Work that stopped at its number of rounds. */
  readonly rounds: readonly IAutoMovieStagingReportRound[];

  /** What was decided for the author. */
  readonly assumed: readonly AutoMovieKinematicsStagingReporting.IAssumed[];

  /** What could not be tested. */
  readonly untested: readonly AutoMovieKinematicsBaseChecking.IUntested[];

  /**
   * What the check found missed, each leg up to the second at which it ended. So the worst second and
   * what is missing there belong to the movement that is played.
   */
  readonly violations: readonly IAutoMovieResolvedViolation[];

  /** What was told, at its places in the declaration. */
  readonly told: readonly AutoMovieKinematicsStepPlaying.ITold[];
}
