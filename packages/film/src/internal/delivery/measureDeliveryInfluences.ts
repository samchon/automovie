import type {
  IAutoMovieExportObservation, IAutoMovieFilmDeliveryGeneration, IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import type { IDeliveryCapture } from "./IDeliveryCapture";
import type { IDeliveryReduction } from "./IDeliveryReduction";
import { deliveryNodes } from "./deliveryNodes";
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
    const width: number = "influences" in source ? source.influences ?? 4 : 4;
    if (!Number.isSafeInteger(vertices) || !vertices || !positions.every(Number.isFinite) ||
      !Number.isSafeInteger(width) || width <= 0 || source.weights.length !== vertices * width ||
      source.boneIndices.length !== source.weights.length || !joints.length ||
      inverse.length !== joints.length * 16 || !inverse.every(Number.isFinite) ||
      !weights.length || weights.length !== indices.length) return null;
    for (let i: number = 0; i < source.weights.length; ++i) {
      const joint: number = source.boneIndices[i]!;
      if (!(source.weights[i]! >= 0 && Number.isFinite(source.weights[i]) &&
        Number.isSafeInteger(joint) && joint >= 0 && joint < joints.length)) return null;
    }
    for (const [bank, values] of weights.entries()) {
      if (values.length !== vertices * 4 || indices[bank]!.length !== values.length) return null;
      for (const [i, value] of values.entries()) {
        if (value === 0) continue;
        const joint: number = indices[bank]![i]!;
        if (!(value > 0 && Number.isFinite(value) && joint < joints.length)) return null;
        const start: number = Math.floor(i / 4) * width;
        let row: number = start;
        while (row < start + width && (source.weights[row] === 0 || source.boneIndices[row] !== joint)) ++row;
        if (row === start + width) return null;
      }
    }
    const study: IDeliveryReduction = { ...input, differences: prepareDeliveryWeightDifferences(source, input), evidence: [] };
    ordered.push(study);
    const group: IDeliveryReduction[] = groups.get(input.document) ?? [];
    group.push(study);
    groups.set(input.document, group);
  }
  for (const [document, group] of groups) {
    const table: ReturnType<typeof deliveryNodes> = deliveryNodes(resources, document);
    if (!table || group.some((study): boolean => !table.nodes[study.node] ||
      study.joints.some((joint): boolean => !table.nodes[joint]))) return null;
    const probe: ReturnType<typeof prepareDeliveryReductionProbe> =
      prepareDeliveryReductionProbe(table.nodes, table.parents, group);
    for (const capture of captures) {
      const key: string = capture.segment.source ? capture.segment.entryId : captures[0]!.segment.entryId;
      if (key === document && !probe(capture)) return null;
    }
  }
  const result: IAutoMovieExportObservation[] = [];
  for (const study of ordered) {
    const row: IAutoMovieExportObservation | undefined = study.evidence[0];
    if (row?.type !== "measured" || !Number.isFinite(row.maximum)) return null;
    result.push(row);
  }
  return result;
}
