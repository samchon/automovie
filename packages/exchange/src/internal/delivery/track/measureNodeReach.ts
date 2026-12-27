import type {
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IGltfNode } from "../gltf/IGltfNode";
import { measureLength3 } from "../gltf/measureLength3";

/**
 * Measure how far the origin of a node that hangs from each node can lie from it, over
 * all observed values of a take. A turn that errs by an angle carries such an origin by at
 * most the chord of that angle at this reach. It bounds neither skins nor the gaps
 * between the observations.
 *
 * @param nodes The nodes of the file at rest, each after the one that it hangs from.
 * @returns Metres for each node.
 *
 * @reference [ACL](https://github.com/nfrechette/acl): the error of a rigid shell
 */
export function measureNodeReach(
  nodes: readonly IGltfNode[],
  take: Pick<IAutoMovieFilmDeliveryCapture.ITake, "tracks" | "rows">,
): Float64Array {
  const lengths: number[] = nodes.map(({ matrix: m, translation: t }): number =>
    m
      ? measureLength3(m[12]!, m[13]!, m[14]!)
      : t
        ? length(t)
        : 0);
  const scales: number[] = nodes.map(({ matrix: m, scale: s }): number =>
    m
      ? Math.max(
          measureLength3(m[0]!, m[1]!, m[2]!),
          measureLength3(m[4]!, m[5]!, m[6]!),
          measureLength3(m[8]!, m[9]!, m[10]!),
        )
      : s
        ? largest(s)
        : 1);
  for (const [slot, { channels }] of take.tracks.entries()) {
    const channel: IAutoMovieFilmDeliveryPlan.IChannel = channels[0]!;
    if (
      channel.type !== "node" ||
      (channel.property !== "translation" && channel.property !== "scale")
    )
      continue;
    const moves: boolean = channel.property === "translation";
    let maximum: number = 0;
    for (const row of take.rows)
      maximum =
        Math.max(maximum, moves ? length(row[slot]!) : largest(row[slot]!));
    (moves ? lengths : scales)[channel.node] = maximum;
  }
  for (const [i, { children }] of nodes.entries())
    for (const child of children ?? []) {
      lengths[child] = lengths[child]! * scales[i]!;
      scales[child] = scales[child]! * scales[i]!;
    }
  const reach: Float64Array = new Float64Array(nodes.length);
  for (let i: number = nodes.length - 1; i >= 0; --i)
    for (const child of nodes[i]!.children ?? [])
      reach[i] = Math.max(reach[i]!, lengths[child]! + reach[child]!);
  return reach;
}

function length(value: ArrayLike<number>): number {
  return measureLength3(value[0]!, value[1]!, value[2]!);
}

function largest(value: ArrayLike<number>): number {
  return Math.max(Math.abs(value[0]!), Math.abs(value[1]!), Math.abs(value[2]!));
}
