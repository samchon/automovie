import type { IAutoMovieSkinSurface } from "@automovie/interface";

/**
 * A solved surface that may still have to be shaded.
 *
 * Its `shading` is empty before it is shaded. Only a surface that is drawn needs its normals.
 */
export interface ISkinSurface extends IAutoMovieSkinSurface {
  /**
   * The displacements of the vertices that the correctives move, xyz in metres,
   * which shading reads. Null at rest and once the surface is shaded.
   */
  readonly offsets: Float64Array | null;
}
