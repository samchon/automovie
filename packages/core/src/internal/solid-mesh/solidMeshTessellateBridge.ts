import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidMesh,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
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
      AutoMovieCoreSolidVector.norm(normal) >
      AutoMovieCoreSolidVector.norm(best)
    )
      best = normal;
  }
  return AutoMovieCoreSolidVector.dot(best, out) < 0
    ? band.map(
        ([a, b, c]: [number, number, number]): [number, number, number] => [
          a,
          c,
          b,
        ],
      )
    : band;
}
