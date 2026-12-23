import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";

export function solidMeshLoopArc(
  mesh: IAutoMovieSolidMesh.IMesh,
  ids: readonly number[],
): number[] {
  /** Read a mesh vertex's position. */
  function p(v: number): AutoMovieVector3Tuple {
    return [
      mesh.positions[3 * v]!,
      mesh.positions[3 * v + 1]!,
      mesh.positions[3 * v + 2]!,
    ];
  }
  const out: number[] = [0];
  for (let k: number = 1; k < ids.length; k++)
    out.push(out[k - 1]! + AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(p(ids[k]!), p(ids[k - 1]!))));
  const total: number =
    out[ids.length -
      1]! +
      AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(p(ids[0]!), p(ids[ids.length - 1]!)));
  return out.map((x: number): number =>
    total > 0 ? (2 * Math.PI * x) / total : 0,
  );
}
