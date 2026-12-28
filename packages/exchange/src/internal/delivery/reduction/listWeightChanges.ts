import type { IAutoMovieFilmDeliveryGeneration } from "@automovie/interface";

import type { IWeightChanges } from "./IWeightChanges";

/**
 * List what packing changed in the weights of a skin.
 *
 * Several influences of one joint count as one. An influence that names no joint or
 * has no positive weight counts for nothing, as it does in the packing, so a vertex
 * without any other one gains the joint that the file gives it. The changes depend on
 * the mesh alone, never on an instance or a pose.
 */
export function listWeightChanges(
  { source, indices, weights, joints: palette }: Pick<
    IAutoMovieFilmDeliveryGeneration.IInfluence,
    "source" | "indices" | "weights" | "joints"
  >,
): IWeightChanges {
  const count: number = weights[0]!.length / 4;
  const width: number = source.weights.length / count;
  const vertices: number[] = [];
  const offsets: number[] = [0];
  const joints: number[] = [];
  const deltas: number[] = [];
  const totals: number[] = [];
  const slots: number[] = [];
  const changes: number[] = [];
  for (let vertex: number = 0; vertex < count; ++vertex) {
    slots.length = 0;
    changes.length = 0;
    for (let i: number = vertex * width; i < (vertex + 1) * width; ++i) {
      const joint: number = source.boneIndices[i]!;
      if (Number.isInteger(joint) && joint >= 0 && joint < palette.length)
        add(joint, source.weights[i]!, -1);
    }
    for (const [bank, packed] of weights.entries())
      for (let i: number = 4 * vertex; i < 4 * vertex + 4; ++i)
        add(indices[bank]![i]!, packed[i]!, 1);
    let total: number = 0;
    for (const [i, change] of changes.entries()) {
      if (change === 0) continue;
      joints.push(slots[i]!);
      deltas.push(change);
      total += Math.abs(change);
    }
    if (total === 0) continue;
    vertices.push(vertex);
    offsets.push(joints.length);
    totals.push(total);
  }
  return {
    vertices: Int32Array.from(vertices),
    offsets: Int32Array.from(offsets),
    joints: Uint16Array.from(joints),
    deltas: Float64Array.from(deltas),
    totals: Float64Array.from(totals),
  };

  function add(joint: number, weight: number, sign: 1 | -1): void {
    const counts: boolean = weight > 0;
    if (!counts) return;
    const at: number = slots.indexOf(joint);
    if (at >= 0) changes[at] = changes[at]! + sign * weight;
    else {
      slots.push(joint);
      changes.push(sign * weight);
    }
  }
}
