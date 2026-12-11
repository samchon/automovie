import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";

/**
 * Extract the band and sac once, then index their posed triangles per pose.
 * Include triangles shared with the rim. The sheet's normal points into air.
 */
export function prepareHumanMouthLiningQuery(
  prepared: IAutoMovieHumanPreparedSkin,
): (posed: Float64Array) => (point: readonly number[]) => IAutoMovieSignedMeshQueryHit {
  const triangles: number[] = prepared.bodyMesh.indices!;
  const remap: Map<number, number> = new Map();
  const indices: number[] = [];
  function lining(v: number): boolean {
    return HUMAN_MOUTH_LINING_OWNERS.has(
      prepared.owners[prepared.coordinates[3 * v]!]!,
    );
  }
  for (let i: number = 0; i < triangles.length; i += 3) {
    if (!lining(triangles[i]!) && !lining(triangles[i + 1]!) &&
        !lining(triangles[i + 2]!)) continue;
    for (let j: number = i; j < i + 3; ++j) {
      const v: number = triangles[j]!;
      if (!remap.has(v)) remap.set(v, remap.size);
      indices.push(remap.get(v)!);
    }
  }
  const positions: number[] = new Array(3 * remap.size);
  return (posed: Float64Array): ((point: readonly number[]) => IAutoMovieSignedMeshQueryHit) => {
    remap.forEach((local: number, v: number): void => {
      for (let k: number = 0; k < 3; ++k)
        positions[3 * local + k] = posed[3 * v + k]!;
    });
    return AutoMovieEngineGeometry.createSignedMeshQuery(
      { positions, indices, normals: null, uvs: null, skin: null },
      { boundary: "open" },
    );
  };
}
