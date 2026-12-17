import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieSignedMeshQueryHit,
} from "@automovie/interface";

import type { IHumanMouthLining } from "./IHumanMouthLining";
import { readPreparedMeshBuffers } from "./archive/readPreparedMeshBuffers";
import { pickHumanMouthLining } from "./pickHumanMouthLining";
import { prepareHumanTongueLiningQuery } from "./prepareHumanTongueLiningQuery";

/**
 * Extract the band and sac once, build their immutable open-sheet topology and
 * static preorder BVH once during preparation, then refit only the posed
 * vertex coordinates in `O(F)` per pose without rebuilding topology or
 * re-reading triangle indices.
 */
export function prepareHumanMouthLiningQuery(
  prepared: IAutoMovieHumanPreparedSkin,
  lining: IHumanMouthLining = pickHumanMouthLining(prepared),
): (
  posed: Float64Array,
) => (
  point: readonly number[],
) => IAutoMovieSignedMeshQueryHit {
  const { indices, vertices }: IHumanMouthLining = lining;
  const vertexIds: Int32Array = Int32Array.from(vertices);
  // Snapshot indices once during preparation so later caller mutation of
  // `lining.indices` cannot invalidate or stale-alias cached open-sheet topology.
  const frozenIndices: Int32Array = Int32Array.from(indices);
  const count: number = vertexIds.length;
  const restBody: ArrayLike<number> =
    readPreparedMeshBuffers(prepared.bodyMesh)?.positions ??
    prepared.bodyMesh.positions;
  const restPositions: Float64Array = new Float64Array(3 * count);
  for (let local: number = 0; local < count; ++local) {
    const srcOff: number = 3 * vertexIds[local]!;
    const dstOff: number = 3 * local;
    restPositions[dstOff] = restBody[srcOff]!;
    restPositions[dstOff + 1] = restBody[srcOff + 1]!;
    restPositions[dstOff + 2] = restBody[srcOff + 2]!;
  }
  // Warm the immutable open-sheet topology (exact weld, manifold check, static
  // preorder BVH) once at prepare time under a private key; each posed call
  // refits a fresh coordinate buffer in O(F) without re-reading `lining.indices`
  // or aliasing previously returned query closures.
  const topologyKey: object = {};
  prepareHumanTongueLiningQuery(restPositions, frozenIndices, {
    key: topologyKey,
    restPositions,
  });
  return (
    posed: Float64Array,
  ): ((
    point: readonly number[],
  ) => IAutoMovieSignedMeshQueryHit) => {
    const positions: Float64Array = new Float64Array(3 * count);
    for (let local: number = 0; local < count; ++local) {
      const srcOff: number = 3 * vertexIds[local]!;
      const dstOff: number = 3 * local;
      positions[dstOff] = posed[srcOff]!;
      positions[dstOff + 1] = posed[srcOff + 1]!;
      positions[dstOff + 2] = posed[srcOff + 2]!;
    }
    return prepareHumanTongueLiningQuery(positions, frozenIndices, {
      key: topologyKey,
      restPositions,
    }).query;
  };
}
