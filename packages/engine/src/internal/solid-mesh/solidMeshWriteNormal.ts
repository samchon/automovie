import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

export function solidMeshWriteNormal(
  mesh: Pick<IAutoMovieSolidMesh.IMesh, "positions">,
  triangle: readonly [number, number, number],
): AutoMovieVector3Tuple {
  function point(index: number): AutoMovieVector3Tuple {
    return [
      mesh.positions[3 * index]!,
      mesh.positions[3 * index + 1]!,
      mesh.positions[3 * index + 2]!,
    ];
  }
  return AutoMovieEngineSolidVector.cross(
    AutoMovieEngineSolidVector.sub(point(triangle[1]), point(triangle[0])),
    AutoMovieEngineSolidVector.sub(point(triangle[2]), point(triangle[0])),
  );
}
