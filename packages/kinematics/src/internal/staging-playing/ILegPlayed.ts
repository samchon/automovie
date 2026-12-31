import type { IAutoMovieStagedMotion } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/** The movement of one leg, played as if nothing undecided came. */
export interface ILegPlayed {
  /** The written motion of a whole, unchanged demand, where no other leg joins it. */
  readonly written?: IAutoMovieStagedMotion;

  /** The times with which it was played last. */
  readonly timed: AutoMovieKinematicsStepPlaying.ITimed;

  /** What its rounds have found. */
  readonly state: AutoMovieKinematicsStepPlaying.IPassState;

  /**
   * The second at which bodies met on the way, or `null`. The movement knows nothing of that touch, so
   * it holds up to there only. The next leg goes on from there with the touches of `state`.
   */
  readonly met: number | null;

  /**
   * The declared movement. What it holds of a body that does not begin in the leg is not taken, and
   * neither is a curve before the second of the leg. A mass of a body that begins there begins at
   * that second or later. The runs of loose things are laid in its `pieces`, by `layRuns`.
   */
  readonly played: AutoMovieKinematicsStepPlaying.IPlayed;

  /** The distances that the last look at the movement has read. */
  readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];

  /** The looks of each play of the leg, the last of which is that of the movement. */
  readonly looks: readonly AutoMovieKinematicsStepPlaying.IHistory[];

  /** Every request of the plan, in the order in which the steps name them, with its runs in this leg. */
  readonly loose: readonly AutoMovieKinematicsLooseStopping.ILooseLeg[];

  /**
   * Numbers of the steps that need no more work. A step whose bodies all go on from before is
   * one of them.
   */
  readonly done: ReadonlySet<number>;

  /**
   * Everything that was told for the movement that is played, also what the plan of its times
   * told. The places are those of the staging that was read.
   */
  readonly told: readonly ILegPlayed.IRemark[];
}
export namespace ILegPlayed {
  /** A finding with the second that it speaks of. */
  export interface IRemark {
    /** The finding. */
    readonly finding: AutoMovieKinematicsStepPlaying.IFinding;

    /** The second, or `null` when it speaks of none. */
    readonly second: number | null;
  }
}
