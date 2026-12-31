import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IKeptFlights } from "../flight-timing/IKeptFlights";
import type { IEditionLeg } from "./IEditionLeg";

/** The movement of a whole staging, joined out of its legs. */
export interface IPlayedLegs {
  /** The times of the last leg. They hold the second of everything that has passed too. */
  readonly timed: AutoMovieKinematicsStepPlaying.ITimed;

  /** The whole movement. `checked` is that of the last leg, but for what could not be tested. */
  readonly played: AutoMovieKinematicsStepPlaying.IPlayed;

  /**
   * The distances that were read in this very movement, none when it was joined out of several legs
   * or when something moved by itself in it.
   */
  readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];

  /** Events proved not to occur over their whole stated interval. */
  readonly missedEvents?: AutoMovieKinematicsStagingReporting.IProps["missedEvents"];

  /**
   * Its legs for another edition of the staging, up to the first one from which that takes nothing over. Where the
   * staging failed, those of the edition before follow from there on.
   */
  readonly legs: readonly IEditionLeg[];

  /** Its flights for another edition of the staging, those of all its legs. */
  readonly flights: IKeptFlights;

  /** Everything that moved by itself, in order of time for each request. */
  readonly loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[];

  /** The movement as it was written. */
  readonly motion: IAutoMovieStagedMotion;

  /** What was told of it, at its places in the declaration. */
  readonly findings: readonly AutoMovieKinematicsStepPlaying.IFinding[];
}
export namespace IPlayedLegs {
  /** Failure payload carrying the failing leg reading and any completed earlier-leg prefix. */
  export interface IFailed {
    readonly reading: AutoMovieKinematicsStepPlaying.ILegRead | null;
    readonly prefix?: IPlayedLegs;
  }
}
