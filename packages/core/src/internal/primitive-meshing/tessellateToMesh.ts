import type {
  IAutoMovieMesh,
  IAutoMoviePrimitiveShape,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { tessellate } from "./tessellate";

export function tessellateToMesh(
  shape: IAutoMoviePrimitiveShape,
): IAutoMovieMesh {
  const tessellation: IAutoMovieTessellation = tessellate(shape);
  return {
    positions: tessellation.positions,
    normals: tessellation.normals,
    uvs: null,
    indices: tessellation.indices,
    skin: null,
  };
}
