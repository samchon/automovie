import type {
  IAutoMovieMesh,
  IAutoMoviePrimitiveShape,
  IAutoMovieTessellation,
} from "@automovie/interface";

import { tessellate } from "./tessellate";

/** Mesh a primitive shape, with the points of another one of its kind where that is given. */
export function tessellateToMesh(
  shape: IAutoMoviePrimitiveShape,
  like?: IAutoMoviePrimitiveShape,
): IAutoMovieMesh {
  const tessellation: IAutoMovieTessellation = tessellate(shape, like);
  return {
    positions: tessellation.positions,
    normals: tessellation.normals,
    uvs: null,
    indices: tessellation.indices,
    skin: null,
  };
}
