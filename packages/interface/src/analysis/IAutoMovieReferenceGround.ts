import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * The reference ground as one plane that defines the horizon.
 *
 * The current solvers read only `up`.
 */
export interface IAutoMovieReferenceGround {
  /** World direction pointing from the ground into the sky; finite, non-zero. */
  up: IAutoMovieVector3;

  /**
   * Plane constant in metres: `dot(normalize(up), point) = elevation`. No
   * solver evaluates it yet.
   */
  elevation: number;
}
