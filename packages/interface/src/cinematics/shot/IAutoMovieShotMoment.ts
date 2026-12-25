import type { IAutoMovieCompilerLocation } from "../../compiler";

/** A moment that a staging declares, by the statement that owns it. */
export interface IAutoMovieShotMoment {
  readonly type: "moment";
  readonly location?: IAutoMovieCompilerLocation;

  /** Ids of the enclosing cycles and groups, then of the statement itself. */
  readonly path: readonly [string, ...string[]];

  /**
   * The pass in each enclosing cycle, outermost first, from 0. A negative number
   * counts back from the last pass. Empty outside cycles.
   */
  readonly passes: readonly number[];

  /** `at` for an instant. `begin` and `end` for a statement that lasts. */
  readonly side: "at" | "begin" | "end";

  /** Seconds after it, negative for before. */
  readonly offset: number;
}
