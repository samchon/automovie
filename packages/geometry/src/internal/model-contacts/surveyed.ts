import type {
  IAutoMovieMesh,
} from "@automovie/interface";

import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IMeshGapSurface } from "../mesh-separation/IMeshGapSurface";
import { prepareMeshGapSurface } from "../mesh-separation/prepareMeshGapSurface";
import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import type { IBoundsResult } from "./IBoundsResult";
import type { IPlacedContactPart } from "./IPlacedContactPart";
import { bounds } from "./bounds";
import { contactIndices } from "./contactIndices";

/*
 * Survey one placed part, refusing it, by name, when it has no triangle.
 */
export function surveyed(
  id: string,
  label: string,
  mesh: IAutoMovieMesh,
): IPlacedContactPart {
  const indices: ArrayLike<number> = contactIndices(mesh, label);
  const p: ArrayLike<number> = mesh.positions;
  const { low, high }: IBoundsResult = bounds(mesh);
  const triCount: number = indices.length / 3;
  const centroids: number[][] = new Array<number[]>(triCount);
  const areas: number[] = new Array<number>(triCount);
  let area: number = 0;
  for (let t: number = 0, at: number = 0; t < triCount; ++t, at += 3) {
    const a: number = indices[at]! * 3;
    const b: number = indices[at + 1]! * 3;
    const c: number = indices[at + 2]! * 3;
    const ax: number = p[a]!;
    const ay: number = p[a + 1]!;
    const az: number = p[a + 2]!;
    const bx: number = p[b]!;
    const by: number = p[b + 1]!;
    const bz: number = p[b + 2]!;
    const cx: number = p[c]!;
    const cy: number = p[c + 1]!;
    const cz: number = p[c + 2]!;
    centroids[t] = [(ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3];
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const size: number =
      hypotBinary64(
        aby * acz - abz * acy,
        abz * acx - abx * acz,
        abx * acy - aby * acx,
      ) / 2;
    areas[t] = size;
    area += size;
  }
  let surfaceCache: IMeshGapSurface | undefined;
  let query: IPlacedContactPart["winding"] | undefined;
  let crossing: AutoMovieGeometryMeshCrossingQuery | undefined;
  return {
    id,
    mesh,
    low,
    high,
    centroids,
    areas,
    area,
    get surface(): IMeshGapSurface {
      return (surfaceCache ??= prepareMeshGapSurface(mesh, label));
    },
    crossing: (): AutoMovieGeometryMeshCrossingQuery =>
      (crossing ??= AutoMovieGeometryMeshCrossingQuery.prepare(mesh)),
    winding: (
      point: readonly number[],
    ): ReturnType<IPlacedContactPart["winding"]> =>
      (query ??= createMeshWindingQuery(mesh, true))(point),
  };
}
