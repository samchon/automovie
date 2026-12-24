import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotEasing } from "./IAutoMovieShotEasing";
import type { IAutoMovieShotStation } from "./IAutoMovieShotStation";

/**
 * Lead the camera through any number of placements.
 *
 * At a key its placement alone holds, and so do the first one before the first
 * key and the last one after the last key. Between two keys both placements are
 * resolved at the asked instant, and the world position is blended along the
 * straight line and the orientation along the shortest arc. A key may repeat a
 * placement to rest there.
 *
 * A hold freezes that evaluation before push and focus. Refuse a required
 * placement that cannot be solved without substituting a different one.
 */
export interface IAutoMovieShotKeys {
  readonly type: "keys";
  readonly location: IAutoMovieCompilerLocation;
  /**
   * Placements in increasing shot seconds.
   *
   * @minItems 2
   */
  readonly keys: readonly IAutoMovieShotKeys.IKey[];
}

export namespace IAutoMovieShotKeys {
  export interface IKey {
    readonly location: IAutoMovieCompilerLocation;
    /**
     * Shot-local seconds.
     *
     * @minimum 0
     */
    readonly seconds: number;
    readonly placement: IAutoMovieShotStation;
    /** From this key to the next. Omitted, `linear`. */
    readonly easing?: IAutoMovieShotEasing;
  }
}
