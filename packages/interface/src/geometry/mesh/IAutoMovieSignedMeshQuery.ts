import type { IAutoMovieSignedMeshQueryHit } from "./IAutoMovieSignedMeshQueryHit";

/**
 * A compiled oriented surface, asked for the nearest point to any XYZ point in
 * its mesh-local frame, metres.
 */
export interface IAutoMovieSignedMeshQuery {
  (point: readonly number[]): IAutoMovieSignedMeshQueryHit;

  /**
   * Ordinals of the triangles without area, ascending. All three corners lie
   * on one line within the mesh's weld distance. They support no hit; the faces around them meet across them.
   */
  readonly flat: readonly number[];
}
