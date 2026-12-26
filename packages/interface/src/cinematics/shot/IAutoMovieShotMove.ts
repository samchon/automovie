import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieShotEasing } from "./IAutoMovieShotEasing";
import type { IAutoMovieShotStation } from "./IAutoMovieShotStation";

/**
 * Change composition between two independently resolved camera poses.
 *
 * Through the opening instant use the starting composition alone. From the
 * closing instant use the destination alone. Inside the move, resolve both
 * at the same evaluation instant and blend them by the eased share of the
 * elapsed shot time: about a region where `around` names one, otherwise the
 * world position linearly and the orientation along the shortest rotation arc.
 *
 * A hold freezes that evaluation before push and focus. A required composition
 * that cannot be solved reports a finding without substituting a different fit.
 */
export interface IAutoMovieShotMove {
  readonly type: "move";
  readonly location?: IAutoMovieCompilerLocation;
  readonly from: IAutoMovieShotStation;
  readonly to: IAutoMovieShotStation;
  /** Omitted, `linear`. */
  readonly easing?: IAutoMovieShotEasing;
  /**
   * Id of the region of the shot that the camera moves about.
   *
   * The direction from the middle of the region to the camera, the logarithm of
   * their distance and the place of that middle in the picture are blended, so
   * the region does not wander in the picture. Reports a finding where the shot
   * has no such region, or where the two directions are opposite and leave the way open.
   */
  readonly around?: string;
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
