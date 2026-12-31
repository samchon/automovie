import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IPlayedStaging } from "./IPlayedStaging";

/** What is asked of whoever plays a whole staging. */
export interface IStagingPlay {
  /** The services of this compilation. */
  readonly passes: AutoMovieKinematicsStepPlaying.IPasses;

  readonly staging: IAutoMovieStaging;

  /** The state of the motion from which it goes on, or `null` when nothing went before. */
  readonly continues: IAutoMovieStagedState | null;

  /** The part of the motion that is read. Absent, all of it. */
  readonly demand?: IAutoMovieStagingDemand;

  /**
   * Default riding supports bound by Compiler across direct staging and part-space playback (#8811).
   * Kinematics resolves each active interval after choices and clocks without auto-return.
   */
  readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];

  /** Body ids whose start comes from a placement when no earlier state supplies it. */
  readonly placementStarts?: readonly string[];

  /**
   * The answer for another edition of the staging. The bodies that both move in the same way keep its
   * movement, and the answer is the same as without it. Absent or `null`, everything is played.
   */
  readonly before?: IPlayedStaging | null;

  /** Reads the rig that a body names. */
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    asked: IStagingPlay.IRigAsked,
  ) => IAutoMovieStagingResult<IAutoMovieRig, IAutoMovieRig | null>;

  /** Looks at the finished motion and tells more of it, at places of the resolved staging. Absent, nothing. */
  readonly inspect?: (
    seen: IStagingPlay.ISeen,
  ) => readonly AutoMovieKinematicsStepPlaying.IFinding[];
}
export namespace IStagingPlay {
  /** What the staging reads of a rig beside its joints and solids. */
  export interface IRigAsked {
    /** Whether a clearance is measured from what is drawn, so that the rig states how far that lies outside the solids. */
    readonly drawn: boolean;
  }

  /** A motion that was played, before its findings are gathered. */
  export interface ISeen {
    /** The bodies as they are declared. */
    readonly bodies: readonly IAutoMovieStagingBody[];

    readonly motion: IAutoMovieStagedMotion;

    /** The resolved staging at its seconds. Absent, every body only stands. */
    readonly timed: AutoMovieKinematicsStepPlaying.IDrawn["timed"];
  }
}
