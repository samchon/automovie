import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { solidMeshWriteNormal } from "./solidMeshWriteNormal";

export function solidMeshWriteEmit(
  mesh: IAutoMovieSolidMesh.IMesh,
  triangles: readonly [number, number, number][],
  sign: number | ((t: number) => AutoMovieVector3Tuple),
  known: boolean = false,
): void {
  let flip: boolean;
  if (known || typeof sign === "number") flip = (sign as number) < 0;
  else {
    let best: number = -1;
    let size: number = 0;
    triangles.forEach(
      (triangle: readonly [number, number, number], index: number): void => {
        const n: number = AutoMovieEngineSolidVector.norm(
          solidMeshWriteNormal(mesh, triangle),
        );
        if (n > size) {
          size = n;
          best = index;
        }
      },
    );
    flip = best >= 0 && AutoMovieEngineSolidVector.dot(solidMeshWriteNormal(mesh, triangles[best]!), sign(best)) < 0;
  }
  for (const triangle of triangles) {
    const [a, b, c]: [number, number, number] = triangle;
    mesh.indices.push(...(flip ? [a, c, b] : [a, b, c]));
  }
}
