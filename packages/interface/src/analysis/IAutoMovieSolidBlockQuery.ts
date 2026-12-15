import type { IAutoMovieHalfSpacePlane } from "../architecture/IAutoMovieHalfSpacePlane";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Data and callback contracts shared by the SolidBlockQuery operations. */
export namespace IAutoMovieSolidBlockQuery {
  /**
   * Whether a ray from `origin` along a unit `direction` is stopped by one
   * convex solid before `maxDistance`.
   *
   * Uses the analytic slab test over the half-spaces. A ray starting inside is
   * blocked; a ray leaving from a face is not. A slope of `1e-12` or less
   * against a plane never crosses it.
   */
  export interface IProps {
    /** World-space ray origin in metres. */
    origin: IAutoMovieVector3;

    /** Unit ray direction. */
    direction: IAutoMovieVector3;

    /** Half-spaces whose intersection is the solid. */
    planes: readonly IAutoMovieHalfSpacePlane[];

    /** Furthest parameter that counts as a hit; `Infinity` for a sky ray. */
    maxDistance: number;
  }
}
