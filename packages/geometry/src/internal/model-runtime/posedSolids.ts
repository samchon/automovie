import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import type { IModelPose } from "./IModelPose";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { posedPartSolids } from "./posedPartSolids";
import { selectModelPartIndices } from "./selectModelPartIndices";

/**
 * Transform each retained rest-space collider once, posing only the selected parts in drawing order.
 *
 * @param requireSolid Whether a selected part without a collider is a miss, or passed over.
 * @param tell Hears of each part that is missing or has no collider, and the others are
 *   given. Without it the first one throws.
 * @param issues Hears what a solid that a channel changes misses at the value of the pose.
 */
export function posedSolids(
  record: IModelRecord,
  posed: IModelPose,
  ids?: readonly string[],
  requireSolid: boolean = false,
  tell: (reason: string, id: string) => void = (reason) => {
    throw new RangeError(reason);
  },
  partIndex?: ReadonlyMap<string, number>,
  featureIndex?: ReadonlyMap<string, readonly string[]>,
  issues?: ModelIssues,
): IAutoMoviePhysicalShape[] {
  const indices: readonly number[] = selectModelPartIndices(
    record,
    ids,
    tell,
    partIndex,
    featureIndex,
  );
  const result: IAutoMoviePhysicalShape[] = [];
  for (const index of indices) {
    const shapes = posedPartSolids(record, posed, index, issues);
    if (!shapes.length && requireSolid) {
      const { id } = record.model.parts[index]!;
      tell(`Missing collider on ${id}`, id);
    }
    for (const shape of shapes) result.push(shape);
  }
  return result;
}
