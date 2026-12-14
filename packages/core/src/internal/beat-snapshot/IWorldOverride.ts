import { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

/**
 * A baked world transform and its trailing velocity, overriding the fold.
 */
export interface IWorldOverride {
  /**
   * Effective world TRS composed from the shot-local object-channel authority.
   */
  transform: IAutoMovieTransform;

  /**
   * Backward world velocity in metres per second, zero for an unreadable
   * difference window.
   */
  rootVelocity: IAutoMovieVector3;
}
