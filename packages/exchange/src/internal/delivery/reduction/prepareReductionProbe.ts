import type {
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieNodeChannel,
} from "@automovie/interface";

import type { IGltfNode } from "../gltf/IGltfNode";
import type { IPosedNode } from "./IPosedNode";
import type { IReductionStudy } from "./IReductionStudy";
import { measureReduction } from "./measureReduction";

/**
 * Prepare to pose the skins of one document at each instant of a take. Only the
 * joints and what they hang from are placed, and each take starts from the file at rest.
 *
 * @param defaults The nodes at rest, each after the one that it hangs from.
 */
export function prepareReductionProbe(
  defaults: readonly IGltfNode[],
  studies: readonly IReductionStudy[],
): (take: IAutoMovieFilmDeliveryCapture.ITake) => void {
  const parents: Int32Array = new Int32Array(defaults.length).fill(-1);
  for (const [i, { children }] of defaults.entries())
    for (const child of children ?? []) parents[child] = i;
  const needed: Set<number> = new Set();
  for (const { joints } of studies)
    for (const joint of joints)
      for (let i: number = joint; i >= 0 && !needed.has(i); i = parents[i]!)
        needed.add(i);
  const chain: readonly number[] = [...needed].sort(
    (a: number, b: number): number => a - b,
  );
  const world: Float64Array[] = [];
  for (const i of chain) world[i] = new Float64Array(16);
  const local: Float64Array = new Float64Array(16);
  const scratch: Float64Array = new Float64Array(
    Math.max(
      0,
      ...studies.map(({ targets, positions }): number =>
        targets?.length ? positions.length : 0),
    ),
  );
  return (take: IAutoMovieFilmDeliveryCapture.ITake): void => {
    const nodes: IPosedNode[] = defaults.slice();
    const moved: {
      readonly node: IPosedNode;
      readonly property: IAutoMovieNodeChannel["path"];
      readonly slot: number;
    }[] = [];
    const own: Map<number, IPosedNode> = new Map();
    for (const [slot, { channels: [channel] }] of take.tracks.entries()) {
      if (channel?.type !== "node") continue;
      const node: IPosedNode = own.get(channel.node) ??
        { ...defaults[channel.node]! };
      own.set(channel.node, node);
      nodes[channel.node] = node;
      moved.push({ node, property: channel.property, slot });
    }
    if (!take.rows.length) return probe(["rest"]);
    for (const [i, row] of take.rows.entries()) {
      for (const { node, property, slot } of moved) node[property] = row[slot]!;
      const side: string | undefined = take.segment.probes[i]!.side;
      probe([
        "clip",
        take.prefix.at(-1)!,
        "second",
        String(take.instants[i]),
        side === "left" ? "before" : side === "right" ? "after" : "at",
      ]);
    }

    function probe(witness: readonly string[]): void {
      for (const index of chain) {
        const parent: number = parents[index]!;
        placeNode(nodes[index]!, parent < 0 ? world[index]! : local);
        if (parent >= 0) multiplyInto(world[index]!, world[parent]!, local);
      }
      for (const study of studies)
        measureReduction(
          study,
          world,
          nodes[study.node]!.weights,
          witness,
          scratch,
        );
    }
  };
}

/** Write the local matrix of a node in column order. */
function placeNode(
  { matrix, translation: t, rotation: q, scale: s }: IPosedNode,
  target: Float64Array,
): void {
  if (matrix) return target.set(matrix);
  const x: number = q?.[0] ?? 0;
  const y: number = q?.[1] ?? 0;
  const z: number = q?.[2] ?? 0;
  const w: number = q?.[3] ?? 1;
  const sx: number = s?.[0] ?? 1;
  const sy: number = s?.[1] ?? 1;
  const sz: number = s?.[2] ?? 1;
  const x2: number = x + x;
  const y2: number = y + y;
  const z2: number = z + z;
  target[0] = (1 - (y * y2 + z * z2)) * sx;
  target[1] = (x * y2 + w * z2) * sx;
  target[2] = (x * z2 - w * y2) * sx;
  target[3] = 0;
  target[4] = (x * y2 - w * z2) * sy;
  target[5] = (1 - (x * x2 + z * z2)) * sy;
  target[6] = (y * z2 + w * x2) * sy;
  target[7] = 0;
  target[8] = (x * z2 + w * y2) * sz;
  target[9] = (y * z2 - w * x2) * sz;
  target[10] = (1 - (x * x2 + y * y2)) * sz;
  target[11] = 0;
  target[12] = t?.[0] ?? 0;
  target[13] = t?.[1] ?? 0;
  target[14] = t?.[2] ?? 0;
  target[15] = 1;
}

/** Write the product of two matrices in column order into a third. */
function multiplyInto(target: Float64Array, a: Float64Array, b: Float64Array): void {
  for (let c: number = 0; c < 16; c += 4)
    for (let row: number = 0; row < 4; ++row)
      target[c + row] = a[row]! * b[c]! + a[4 + row]! * b[c + 1]! +
        a[8 + row]! * b[c + 2]! + a[12 + row]! * b[c + 3]!;
}
