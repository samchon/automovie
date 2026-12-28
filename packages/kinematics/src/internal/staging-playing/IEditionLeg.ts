import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IFinished } from "./IFinished";

/** One leg of a staging, from which another edition of it takes what it did not change. */
export interface IEditionLeg {
  /** Its times. */
  readonly timed: AutoMovieKinematicsStepPlaying.ITimed;

  /** The second at which it begins. */
  readonly second: number;

  /** The second at which it ends, `Infinity` for the last one. */
  readonly end: number;

  /** Ids of the bodies that began in it. */
  readonly begun: ReadonlySet<string>;

  /** What it has given for them, played on behind its end as if nothing had been decided. */
  readonly behind: IFinished;

  /** Ids of those with work that was left out, because it begins behind the end of the leg. */
  readonly undone: ReadonlySet<string>;

  /** Ids of the bodies that another edition moves anew in any case. */
  readonly open: ReadonlySet<string>;

  /** The looks of each play of it, in their order. */
  readonly looks: readonly AutoMovieKinematicsStepPlaying.IHistory[];
}
