import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IModelPose } from "./IModelPose";
import type { IModelRecord } from "./IModelRecord";
import type { IPlacedCore } from "./IPlacedCore";
import type { ModelIssues } from "./ModelIssues";
import type { prepareModelCores } from "./prepareModelCores";
import { selectModelPartIndices } from "./selectModelPartIndices";

/**
 * Place the solids of named parts, posing only those parts in the model's drawing order.
 *
 * @param tell Hears of each part that is missing or has no collider, and the others are given.
 * @param issues Hears what a solid that a channel changes misses at the value of the pose.
 */
export function posedCores(
  record: IModelRecord,
  cores: ReturnType<typeof prepareModelCores>,
  posed: IModelPose,
  ids: readonly string[],
  tell: (reason: string, id: string) => void,
  issues: ModelIssues,
  partIndex?: ReadonlyMap<string, number>,
  featureIndex?: ReadonlyMap<string, readonly string[]>,
): readonly IPlacedCore[] {
  const indices: readonly number[] = selectModelPartIndices(
    record,
    ids,
    tell,
    partIndex,
    featureIndex,
  );
  const result: IPlacedCore[] = [];
  for (const index of indices) {
    const part: IAutoMovieModelPart = posed.part ? posed.part(index) : posed.parts[index]!;
    const placed: readonly IPlacedCore[] = cores(index, part, posed.solids(index, issues));
    if (placed.length === 0) tell(`Missing collider on ${part.id}`, part.id);
    result.push(...placed);
  }
  return result;
}
