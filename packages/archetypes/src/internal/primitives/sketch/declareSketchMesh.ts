import type { IAutoMovieMesh, IAutoMovieMeshGeometry } from "@automovie/interface";

/** Explicit rigid triangles used as a drawing form. */
export function declareSketchMesh(mesh: IAutoMovieMesh): IAutoMovieMeshGeometry {
  return { type: "mesh", mesh };
}
