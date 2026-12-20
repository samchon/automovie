import type { IAutoMovieMeshTarget } from "@automovie/interface";

export function emptyMeshTarget(): IAutoMovieMeshTarget {
  return {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
}
