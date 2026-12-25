import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import type {
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsLooseStopping,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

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
}
export namespace IPlayedStaging {
  /** Data retained to compute `reportStaging` lazily on demand. */
  export type ReportBasis =
    | IPlayedBasis
    | IStandingBasis;

  /** Report inputs for a staging whose movement was played. */
  export interface IPlayedBasis {
    readonly type: "played";
    readonly timed: AutoMovieKinematicsStepPlaying.ITimed;
    readonly played: AutoMovieKinematicsStepPlaying.IPlayed;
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
