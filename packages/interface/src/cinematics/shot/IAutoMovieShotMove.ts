import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotPair } from "./IAutoMovieShotPair";
import type { IAutoMovieShotSingle } from "./IAutoMovieShotSingle";

/**
 * Change composition between two independently resolved camera poses.
 *
 * Through the opening instant use the starting composition alone. From the
 * closing instant use the destination alone. Inside the move, resolve both
 * at the same evaluation instant. Interpolate world position linearly and
 * orientation along the shortest rotation arc by elapsed shot-time fraction.
 *
 * A hold freezes that evaluation before push and focus. Refuse a required
 * composition that cannot be solved without substituting a different fit.
 */
export interface IAutoMovieShotMove {
  readonly type: "move";
  readonly location: IAutoMovieCompilerLocation;
  readonly from: IAutoMovieShotSingle | IAutoMovieShotPair;
  readonly to: IAutoMovieShotSingle | IAutoMovieShotPair;
  /**
   * Start in shot seconds.
   *
   * @minimum 0
   */
  readonly start: number;
  /**
   * End in shot seconds, strictly after start.
   *
   * @exclusiveMinimum 0
   */
  readonly end: number;
}
