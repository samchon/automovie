import type {
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWant } from "./IMassWant";

/** What is asked of the common mass of one group, in level axes. */
export interface IMassCourse {
  /** In their order, without a gap. At least one. */
  readonly stretches: readonly IMassStretch[];

  readonly start: IMassPoint;

  /** `null` where nothing is asked of the end. */
  readonly end: IMassPoint | null;

  /** In the order of the wishes. */
  readonly wants: readonly IMassWant[];

  /**
   * How the pass behind this one lies to it, or `null` where none follows. The start then gives
   * the first guess alone, and nothing is asked of the end.
   */
  readonly repeats: IMassCourse.IRepeat | null;

  /** The way that the bodies' own movement gives the mass, in world axes, or `null`. */
  readonly base: IAutoMovieStagedCurve | null;
}
export namespace IMassCourse {
  /** The step from one pass to the next, in level axes. A place is turned and then shifted. */
  export interface IRepeat {
    readonly turn: (vector: IAutoMovieVector3) => IAutoMovieVector3;

    /** The turn back. */
    readonly back: (vector: IAutoMovieVector3) => IAutoMovieVector3;

    /** Metres. */
    readonly shift: IAutoMovieVector3;
  }
}
