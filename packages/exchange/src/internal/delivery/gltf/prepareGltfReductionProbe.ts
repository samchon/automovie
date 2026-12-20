import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfReduction } from "./IGltfReduction";
import type { IGltfTrack } from "./IGltfTrack";
import { isGltfNodePath } from "./isGltfNodePath";
import { measureGltfReduction } from "./measureGltfReduction";

/**
 * Build a local-to-world evaluator over just the ancestors of changed skins.
 * The writer appends each child after its parent. New clips begin from node
 * defaults, so a channel absent from a later clip never inherits a prior key.
 */
export function prepareGltfReductionProbe(
  asset: IGltfAsset,
  studies: readonly IGltfReduction[],
  tracks: readonly IGltfTrack[],
): (frame: readonly number[][], witness: readonly string[]) => void {
  const parents: Int32Array = new Int32Array(asset.nodes.length).fill(-1);
  const needed: Uint8Array = new Uint8Array(asset.nodes.length);
  for (let i: number = 0; i < asset.nodes.length; ++i)
    for (const child of asset.nodes[i]!.children ?? []) parents[child] = i;
  let length: number = 0;
  for (const study of studies) {
    for (const joint of study.joints)
      for (let i: number = joint; i >= 0 && !needed[i]; i = parents[i]!)
        needed[i] = 1;
    if (study.geometry.morphs)
      length = Math.max(length, study.geometry.positions.length);
  }
  const chain: number[] = [];
  for (let i: number = 0; i < needed.length; ++i) if (needed[i]) chain.push(i);
  const world: number[][] = [];
  const nodes: IGltfNode[] = asset.nodes.slice();
  for (const track of tracks) nodes[track.node] = { ...nodes[track.node]! };
  const scratch: Float64Array = new Float64Array(length);
  return function probe(
    frame: readonly number[][],
    witness: readonly string[],
  ): void {
    for (const track of tracks)
      if (isGltfNodePath(track.channel.path))
        nodes[track.node]![track.channel.path] = frame[track.slot]!;
    for (const index of chain) {
      const node: IGltfNode = nodes[index]!;
      const { translation: t, rotation: q, scale: s } = node;
      const local: number[] = node.matrix
        ? Array.from(node.matrix)
        : AutoMovieGeometryMatrix4.compose(
            { x: t?.[0] ?? 0, y: t?.[1] ?? 0, z: t?.[2] ?? 0 },
            { x: q?.[0] ?? 0, y: q?.[1] ?? 0, z: q?.[2] ?? 0, w: q?.[3] ?? 1 },
            { x: s?.[0] ?? 1, y: s?.[1] ?? 1, z: s?.[2] ?? 1 },
          );
      const parent: number = parents[index]!;
      world[index] =
        parent < 0 ? local : AutoMovieGeometryMatrix4.multiply(world[parent]!, local);
    }
    for (const study of studies)
      measureGltfReduction(study, world, nodes[study.node]!.weights, witness, scratch);
  };
}
