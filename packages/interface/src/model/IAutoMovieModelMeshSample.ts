import type { IAutoMovieMesh } from "./IAutoMovieMesh";

/**
 * Drawn triangles in model metres with part placement applied once.
 * Transform normals as directions and preserve vertex order, indexing and
 * winding. The caller owns the returned arrays.
 */
export interface IAutoMovieModelMeshSample {
  readonly type: "mesh";
  readonly mesh: IAutoMovieMesh;
}
