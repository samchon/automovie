import type { IAutoMovieProjectileFirstContact } from "@automovie/interface";

/**
 * A collider that is a fixed plane.
 */
export interface IFirstProjectileContactPlaneCollider {
  collider: IAutoMovieProjectileFirstContact.ICollider;
  plane: IAutoMovieProjectileFirstContact.IPlane;
}
