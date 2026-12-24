import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotDistance } from "./IAutoMovieShotDistance";
import type { IAutoMovieShotEasing } from "./IAutoMovieShotEasing";
import type { IAutoMovieShotTarget } from "./IAutoMovieShotTarget";

/**
 * Pull focus through any number of marks.
 *
 * A mark is a distance or something that may move. Between two keys both marks
 * are measured as depths from the actual camera at the asked instant, and the
 * depth is blended as `blend` says. The first mark holds before the first key and
 * the last one after the last key.
 */
export interface IAutoMovieShotFocusKeys {
  readonly type: "keys";
  readonly location?: IAutoMovieCompilerLocation;
  /**
   * Marks in increasing shot seconds.
   *
   * @minItems 2
   */
  readonly keys: readonly IAutoMovieShotFocusKeys.IKey[];
  /**
   * What runs evenly between two marks: the depth in `metres`, or the reciprocal
   * of the depth as with a `lens`, whose travel is linear in it. Omitted, `metres`.
   */
  readonly blend?: "metres" | "lens";
}

export namespace IAutoMovieShotFocusKeys {
  export interface IKey {
    readonly location?: IAutoMovieCompilerLocation;
    /**
     * Shot-local seconds.
     *
     * @minimum 0
     */
    readonly seconds: number;
    readonly focus: IAutoMovieShotDistance | IAutoMovieShotTarget;
    /** From this key to the next. Omitted, `linear`. */
    readonly easing?: IAutoMovieShotEasing;
  }
}
