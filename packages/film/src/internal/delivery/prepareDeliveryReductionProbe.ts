import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliveryNode } from "./IDeliveryNode";
import type { IDeliveryReduction } from "./IDeliveryReduction";
import { measureDeliveryReduction } from "./measureDeliveryReduction";

// Compile only joint ancestors. Each clip starts from the document defaults.
export function prepareDeliveryReductionProbe(
  defaults: readonly IDeliveryNode[], parents: Int32Array, studies: readonly IDeliveryReduction[],
): (capture: IDeliveryCapture) => boolean {
  const needed: Uint8Array = new Uint8Array(defaults.length);
  let length: number = 0;
  for (const study of studies) {
    for (const joint of study.joints)
      for (let i: number = joint; i >= 0 && !needed[i]; i = parents[i]!)
        needed[i] = 1;
    if (study.targets?.length)
      length = Math.max(length, study.positions.length);
  }
  const chain: number[] = [];
  for (let i: number = 0; i < needed.length; ++i) if (needed[i]) chain.push(i);
  const world: number[][] = [];

  const scratch: Float64Array = new Float64Array(length);
  return function evaluate(capture: IDeliveryCapture): boolean {
    const nodes: IDeliveryNode[] = defaults.slice();
    const targets: { node: IDeliveryNode; property: "translation" | "rotation" | "scale" | "weights"; slot: number }[] = [];
    let cursor: number = 0;
    for (const [slot, law] of capture.laws.entries()) {
      const binding: IAutoMovieFilmDeliveryPlan.IChannel = capture.channels[cursor]!;
      cursor += law.path === "coneAngle" ? 2 : 1;
      if (binding.type !== "node") continue;
      const index: number = binding.node;
      if (!nodes[index] || (nodes[index]!.matrix && binding.property !== "weights")) return false;
      if (nodes[index] === defaults[index]) nodes[index] = { ...nodes[index]! };
      targets.push({ node: nodes[index]!, property: binding.property, slot });
    }
    if (!capture.rows.length) probe(["rest"]);
    for (const [i, frame] of capture.rows.entries()) {
      for (const { node, property, slot } of targets) node[property] = frame[slot]!;
      const side: string | undefined = capture.segment.probes[i]!.side;
      probe(["clip", capture.prefix[capture.prefix.length - 1]!, "second", String(capture.instants[i]),
        side === "left" ? "before" : side === "right" ? "after" : "at"]);
    }
    return true;
    function probe(witness: readonly string[]): void {
      for (const index of chain) {
        const node: IDeliveryNode = nodes[index]!;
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
        measureDeliveryReduction(study, world, nodes[study.node]!.weights, witness, scratch);
    }
  };
}
