import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";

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
  return AutoMovieCoreSolidVector.cross(
    AutoMovieCoreSolidVector.sub(point(triangle[1]), point(triangle[0])),
    AutoMovieCoreSolidVector.sub(point(triangle[2]), point(triangle[0])),
  );
}
