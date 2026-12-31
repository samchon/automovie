import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IModelPose } from "./IModelPose";
import type { IModelRecord } from "./IModelRecord";
import { selectModelPartIndices } from "./selectModelPartIndices";

/**
 * Expand an authored element into its retained cells, posing only the selected parts in drawing order.
 *
 * @param tell Hears of each name that no part has, which selects nothing. Without it the
 *   first one throws.
 */
export function posedParts(
  record: IModelRecord,
  posed: IModelPose,
  ids: readonly string[] | null | undefined,
  tell: (reason: string, id: string) => void = (reason) => {
    throw new RangeError(reason);
  },
  partIndex?: ReadonlyMap<string, number>,
  featureIndex?: ReadonlyMap<string, readonly string[]>,
): readonly IAutoMovieModelPart[] {
  if (ids === null || ids === undefined) return posed.parts;
  const indices: readonly number[] = selectModelPartIndices(
    record,
    ids,
    tell,
    partIndex,
    featureIndex,
  );
  return indices.map((index) => (posed.part ? posed.part(index) : posed.parts[index]!));
}
