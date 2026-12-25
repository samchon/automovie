import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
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
        const n: number = AutoMovieGeometrySolidVector.norm(
          solidMeshWriteNormal(mesh, triangle),
        );
        if (n > size) {
          size = n;
          best = index;
        }
      },
    );
    flip =
      best >= 0 && AutoMovieGeometrySolidVector.dot(solidMeshWriteNormal(mesh, triangles[best]!), sign(best)) < 0;
  }
  if (flip) {
    for (const triangle of triangles)
      mesh.indices.push(triangle[0], triangle[2], triangle[1]);
  } else {
    for (const triangle of triangles)
      mesh.indices.push(triangle[0], triangle[1], triangle[2]);
  }
}
