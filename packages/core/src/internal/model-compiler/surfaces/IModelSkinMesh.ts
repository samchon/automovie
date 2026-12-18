import type { IAutoMovieModelShapeSkin } from "@automovie/interface";

/** A skin's pieces in the model at rest, while they are written one by one. */
export interface IModelSkinMesh {
  /** Vertex positions, metres. */
  readonly positions: number[];

  /** Unit vertex normals. */
  readonly normals: number[];

  /** Outward triangles. */
  readonly indices: number[];

  /** What each vertex follows. */
  readonly influences: (readonly IAutoMovieModelShapeSkin.IInfluence[])[];
}
