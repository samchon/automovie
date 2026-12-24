import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import { solidZipBand } from "../solid-join/solidZipBand";
import { solidMeshLoopAligned } from "./solidMeshLoopAligned";
import { solidMeshLoopArc } from "./solidMeshLoopArc";
import { solidMeshWriteNormal } from "./solidMeshWriteNormal";

export function solidMeshTessellateBridge(
  mesh: IAutoMovieSolidMesh.IMesh,
  ring: readonly number[],
  cycle: readonly number[],
  out: Readonly<AutoMovieVector3Tuple>,
): [number, number, number][] {
  const turned: number[] = solidMeshLoopAligned(mesh, ring, cycle);
  const band: [number, number, number][] = solidZipBand(
    {
      vertices: [...ring],
      angles: solidMeshLoopArc(mesh, ring),
    },
    {
      vertices: turned,
      angles: solidMeshLoopArc(mesh, turned),
    },
  );
  let best: AutoMovieVector3Tuple = [0, 0, 0];
  for (const triangle of band) {
    const normal: AutoMovieVector3Tuple =
      solidMeshWriteNormal(mesh, triangle);
    if (
      AutoMovieGeometrySolidVector.norm(normal) >
      AutoMovieGeometrySolidVector.norm(best)
    )
      best = normal;
  }
  return AutoMovieGeometrySolidVector.dot(best, out) < 0
    ? band.map(
        ([a, b, c]: [number, number, number]): [number, number, number] => [
          a,
          c,
          b,
        ],
      )
    : band;
}
