import type { IAutoMovieMeshRayHit } from "./IAutoMovieMeshRayHit";

/** Intersection in the input triangle's original winding. */
export interface IAutoMovieDetailedMeshRayHit extends IAutoMovieMeshRayHit {
  /** Weights of the three corners in input order. */
  barycentric: [number, number, number];

  /** True when the wound normal points against the ray. */
  frontFacing: boolean;
}
