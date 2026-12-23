import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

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
  return AutoMovieGeometrySolidVector.cross(
    AutoMovieGeometrySolidVector.sub(point(triangle[1]), point(triangle[0])),
    AutoMovieGeometrySolidVector.sub(point(triangle[2]), point(triangle[0])),
  );
}
