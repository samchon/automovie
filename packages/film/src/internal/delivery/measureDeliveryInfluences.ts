import type {
  IAutoMovieExportObservation,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliveryReduction } from "./IDeliveryReduction";
import { deliveryNodes } from "./deliveryNodes";
import { farthestPoint } from "./farthestPoint";
import { prepareDeliveryReductionProbe } from "./prepareDeliveryReductionProbe";
import { prepareDeliveryWeightDifferences } from "./prepareDeliveryWeightDifferences";

export function measureDeliveryInfluences(
  inputs: readonly IAutoMovieFilmDeliveryGeneration.IInfluence[],
  resources: readonly IAutoMovieFilmDeliveryPlan.IResource[],
  captures: readonly IDeliveryCapture[],
): IAutoMovieExportObservation[] | null {
  const groups: Map<string, IDeliveryReduction[]> = new Map();
  const ordered: IDeliveryReduction[] = [];
  for (const input of inputs) {
    const { source, positions, inverse, weights, indices, joints } = input;
    const vertices: number = positions.length / 3;
    const width: number = "influences" in source ? (source.influences ?? 4) : 4;
    if (!Number.isSafeInteger(vertices) || !vertices ||
      !Number.isSafeInteger(width) || width <= 0 || source.weights.length !== vertices * width ||
      source.boneIndices.length !== source.weights.length || !joints.length ||
      inverse.length !== joints.length * 16 ||
      !weights.length || weights.length !== indices.length) return null;
    const sourceWeights: ArrayLike<number> = source.weights;
    const sourceBones: ArrayLike<number> = source.boneIndices;
    for (let i: number = 0; i < sourceWeights.length; ++i) {
      const joint: number = sourceBones[i]!;
      if (sourceWeights[i]! < 0 ||
        !Number.isSafeInteger(joint) || joint < 0 || joint >= joints.length) return null;
    }
    for (let bank: number = 0; bank < weights.length; ++bank) {
      const values: ArrayLike<number> = weights[bank]!;
      const bankIndices: ArrayLike<number> = indices[bank]!;
      if (
        values.length !== vertices * 4 ||
        bankIndices.length !== values.length
      )
        return null;
      for (let i: number = 0; i < values.length; ++i) {
        const value: number = values[i]!;
        if (value === 0) continue;
        const joint: number = bankIndices[i]!;
        if (value <= 0 || joint >= joints.length) return null;
        const start: number = (i >>> 2) * width;
        const end: number = start + width;
        let row: number = start;
        while (
          row < end &&
          (sourceWeights[row] === 0 ||
          sourceBones[row] !== joint)
        )
          ++row;
        if (row === end) return null;
      }
    }
    const differences: Float64Array = prepareDeliveryWeightDifferences(
      source,
      input,
    );
    const changed: number[] = [];
    const changes: number[] = [];
    for (let v: number = 0; v < vertices; ++v) {
      let change: number = 0;
      for (let row: number = v * width; row < (v + 1) * width; ++row)
        change += Math.abs(differences[row]!);
      if (change === 0) continue;
      changed.push(v);
      changes.push(change);
    }
    const study: IDeliveryReduction = {
      ...input,
      differences,
      vertices: Int32Array.from(changed),
      changes: Float64Array.from(changes),
      radius: farthestPoint(positions),
      palette: new Float64Array(12 * joints.length),
      evidence: [],
    };
    ordered.push(study);
    const group: IDeliveryReduction[] = groups.get(input.document) ?? [];
    group.push(study);
    groups.set(input.document, group);
  }
  for (const [document, group] of groups) {
    const table: ReturnType<typeof deliveryNodes> = deliveryNodes(
      resources,
      document,
    );
    if (!table || group.some((study): boolean => !table.nodes[study.node] ||
      study.joints.some((joint): boolean => !table.nodes[joint]))) return null;
    const probe: ReturnType<typeof prepareDeliveryReductionProbe> =
      prepareDeliveryReductionProbe(table.nodes, table.parents, group);
    for (const capture of captures) {
      const key: string = capture.segment.source
        ? capture.segment.entryId
        : captures[0]!.segment.entryId;
      if (key === document && !probe(capture)) return null;
    }
  }
  const result: IAutoMovieExportObservation[] = [];
  for (const study of ordered) {
    const row: IAutoMovieExportObservation | undefined = study.evidence[0];
    // Own-arithmetic overflow sentinel check from measureDeliveryReduction.
    if (row?.type !== "measured" || row.maximum === Infinity) return null;
    result.push(row);
  }
  return result;
}
