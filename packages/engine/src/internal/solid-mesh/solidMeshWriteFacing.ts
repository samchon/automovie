import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { solidMeshWriteOutward } from "./solidMeshWriteOutward";

export function solidMeshWriteFacing(
  mesh: IAutoMovieSolidMesh.IMesh,
  surface: IAutoMovieSolidSurface,
  triangle: readonly [number, number, number],
): AutoMovieVector3Tuple {
  const result: AutoMovieVector3Tuple = [0, 0, 0];
  for (const vertex of triangle) {
    const out: AutoMovieVector3Tuple = solidMeshWriteOutward(
      surface,
      mesh.coordinates[3 * vertex + 1]!,
      mesh.coordinates[3 * vertex + 2]!,
    );
    const length: number = AutoMovieEngineSolidVector.norm(out);
    if (length > 0)
      for (let k: number = 0; k < 3; k++)
        result[k] = result[k]! + out[k]! / length;
  }
  return result;
}
