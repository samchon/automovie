import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";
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
  const world: Float64Array[] = new Array<Float64Array>(defaults.length);
  for (let i: number = 0; i < needed.length; ++i)
    if (needed[i]) {
      chain.push(i);
      world[i] = new Float64Array(16);
    }
  const localBuf: Float64Array = new Float64Array(16);
  const scratch: Float64Array = new Float64Array(length);
  return function evaluate(capture: IDeliveryCapture): boolean {
    const nodes: IDeliveryNode[] = defaults.slice();
    const targets: { node: IDeliveryNode; property: "translation" | "rotation" | "scale" | "weights"; slot: number }[] = [];
    let cursor: number = 0;
    const laws = capture.laws;
    for (let slot: number = 0; slot < laws.length; ++slot) {
      const law = laws[slot]!;
      const binding: IAutoMovieFilmDeliveryPlan.IChannel = capture.channels[cursor]!;
      cursor += DELIVERY_PROPERTIES[law.path].streams.length;
      if (binding.type !== "node") continue;
      const index: number = binding.node;
      if (
        !nodes[index] ||
        (nodes[index]!.matrix &&
        binding.property !== "weights")
      )
        return false;
      if (nodes[index] === defaults[index]) nodes[index] = { ...nodes[index]! };
      targets.push({ node: nodes[index]!, property: binding.property, slot });
    }
    const rows = capture.rows;
    if (!rows.length) probe(["rest"]);
    const clipLabel: string = capture.prefix[capture.prefix.length - 1]!;
    for (let i: number = 0; i < rows.length; ++i) {
      const frame = rows[i]!;
      for (let t: number = 0; t < targets.length; ++t) {
        const target = targets[t]!;
        target.node[target.property] = frame[target.slot]!;
      }
      const side: string | undefined = capture.segment.probes[i]!.side;
      probe([
        "clip",
        clipLabel,
        "second",
        String(capture.instants[i]),
        side === "left" ? "before" : side === "right" ? "after" : "at",
      ]);
    }
    return true;
    function probe(witness: readonly string[]): void {
      for (let ci: number = 0; ci < chain.length; ++ci) {
        const index: number = chain[ci]!;
        const node: IDeliveryNode = nodes[index]!;
        const parent: number = parents[index]!;
        const dst: Float64Array = parent < 0 ? world[index]! : localBuf;
        if (node.matrix) {
          const mat: ArrayLike<number> = node.matrix;
          for (let j: number = 0; j < 16; ++j) dst[j] = mat[j]!;
        } else {
          const { translation: t, rotation: q, scale: s } = node;
          const qx: number = q?.[0] ?? 0;
          const qy: number = q?.[1] ?? 0;
          const qz: number = q?.[2] ?? 0;
          const qw: number = q?.[3] ?? 1;
          const sx: number = s?.[0] ?? 1;
          const sy: number = s?.[1] ?? 1;
          const sz: number = s?.[2] ?? 1;
          const x2: number = qx + qx;
          const y2: number = qy + qy;
          const z2: number = qz + qz;
          const xx: number = qx * x2;
          const xy: number = qx * y2;
          const xz: number = qx * z2;
          const yy: number = qy * y2;
          const yz: number = qy * z2;
          const zz: number = qz * z2;
          const wx: number = qw * x2;
          const wy: number = qw * y2;
          const wz: number = qw * z2;
          dst[0] = (1 - (yy + zz)) * sx;
          dst[1] = (xy + wz) * sx;
          dst[2] = (xz - wy) * sx;
          dst[3] = 0;
          dst[4] = (xy - wz) * sy;
          dst[5] = (1 - (xx + zz)) * sy;
          dst[6] = (yz + wx) * sy;
          dst[7] = 0;
          dst[8] = (xz + wy) * sz;
          dst[9] = (yz - wx) * sz;
          dst[10] = (1 - (xx + yy)) * sz;
          dst[11] = 0;
          dst[12] = t?.[0] ?? 0;
          dst[13] = t?.[1] ?? 0;
          dst[14] = t?.[2] ?? 0;
          dst[15] = 1;
        }
        if (parent >= 0) {
          const a: Float64Array = world[parent]!;
          const out: Float64Array = world[index]!;
          for (let col: number = 0; col < 4; ++col) {
            const c: number = col * 4;
            const b0: number = localBuf[c]!;
            const b1: number = localBuf[c + 1]!;
            const b2: number = localBuf[c + 2]!;
            const b3: number = localBuf[c + 3]!;
            for (let row: number = 0; row < 4; ++row) {
              let sum: number = 0;
              sum += a[row]! * b0;
              sum += a[4 + row]! * b1;
              sum += a[8 + row]! * b2;
              sum += a[12 + row]! * b3;
              out[c + row] = sum;
            }
          }
        }
      }
      for (let si: number = 0; si < studies.length; ++si) {
        const study: IDeliveryReduction = studies[si]!;
        measureDeliveryReduction(
          study,
          world,
          nodes[study.node]!.weights,
          witness,
          scratch,
        );
      }
    }
  };
}
