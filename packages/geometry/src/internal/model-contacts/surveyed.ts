import type {
  IAutoMovieMesh,
} from "@automovie/interface";

import { AutoMovieGeometryMeshCrossingQuery } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import { hypotBinary64 } from "../binary64/binary64Operations";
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
  const centroids: number[][] = [];
  const areas: number[] = [];
  let area: number = 0;
  for (let at: number = 0; at < indices.length; at += 3) {
    const a: number = indices[at]! * 3;
    const b: number = indices[at + 1]! * 3;
    const c: number = indices[at + 2]! * 3;
    centroids.push(
      [0, 1, 2].map(
        (axis: number): number =>
          (p[a + axis]! + p[b + axis]! + p[c + axis]!) / 3,
      ),
    );
    const ab: number[] = [0, 1, 2].map(
      (axis: number): number => p[b + axis]! - p[a + axis]!,
    );
    const ac: number[] = [0, 1, 2].map(
      (axis: number): number => p[c + axis]! - p[a + axis]!,
    );
    const size: number =
      hypotBinary64(
        ab[1]! * ac[2]! - ab[2]! * ac[1]!,
        ab[2]! * ac[0]! - ab[0]! * ac[2]!,
        ab[0]! * ac[1]! - ab[1]! * ac[0]!,
      ) / 2;
    areas.push(size);
    area += size;
  }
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
    surface: prepareMeshGapSurface(mesh, label),
    crossing: (): AutoMovieGeometryMeshCrossingQuery =>
      (crossing ??= AutoMovieGeometryMeshCrossingQuery.prepare(mesh)),
    winding: (
      point: readonly number[],
    ): ReturnType<IPlacedContactPart["winding"]> =>
      (query ??= createMeshWindingQuery(mesh, true))(point),
  };
}
