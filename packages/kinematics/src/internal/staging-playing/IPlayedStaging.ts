import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStagingDemand,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IKeptFlights } from "../flight-timing/IKeptFlights";
import type { IEditionLeg } from "./IEditionLeg";

/**
 * The compiled motion of a staging together with everything needed to lazily
 * build its report or read relation loads without re-solving.
 */
export interface IPlayedStaging {
  /** What is played. */
  readonly motion: IAutoMovieStagedMotion;

  /** Findings collected during declaration reading and motion playing (excluding report findings). */
  readonly findings: readonly AutoMovieKinematicsStepPlaying.IFinding[];

  /** Resolved staging and schedule for relation load reading and reporting. */
  readonly timed?: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;

  /** Deferred payload used only when the full staging report is requested. */
  readonly reportBasis: IPlayedStaging.ReportBasis;

  /**
   * Its legs for another edition of the staging. Absent, that takes nothing over. Where the staging failed, those of the
   * edition before follow behind its own ones.
   */
  readonly legs?: readonly IEditionLeg[];

  /**
   * Its flights for another edition of the staging. They name no number of the staging, so any edition can compare
   * them with its own, in whatever leg they lie. Absent, that flies each flight itself.
   */
  readonly flights?: IKeptFlights;

  /** What was asked beside the staging. Only an equal question takes the legs over. */
  readonly asked?: IPlayedStaging.IAsked;
}
export namespace IPlayedStaging {
  /** Data retained to compute `reportStaging` lazily on demand. */
  export type ReportBasis =
    | IPlayedBasis
    | IStandingBasis;

  /** What is asked of a staging beside itself. */
  export interface IAsked {
    readonly continues: IAutoMovieStagedState | null;
    readonly demand: IAutoMovieStagingDemand | null;
    readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];
    readonly placementStarts?: readonly string[];
  }

  /** Report inputs for a staging whose movement was played. */
  export interface IPlayedBasis {
    readonly type: "played";
    readonly timed: AutoMovieKinematicsStepPlaying.ITimed;
    readonly played: AutoMovieKinematicsStepPlaying.IPlayed;
    readonly missedEvents?: AutoMovieKinematicsStagingReporting.IProps["missedEvents"];
    readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
    readonly loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[];
  }

  /** Report inputs for a fallback staging whose bodies stand still. */
  export interface IStandingBasis {
    readonly type: "standing";
    readonly staging: IAutoMovieResolvedStaging;
    readonly schedule: IAutoMovieResolvedSchedule;
  }
}
