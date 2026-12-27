import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import type { IModelRecord } from "./IModelRecord";
import { posedPartSolids } from "./posedPartSolids";
import { posedParts } from "./posedParts";

/**
 * Transform each retained rest-space collider once, in the model's drawing order.
 *
 * @param requireSolid Whether a selected part without a collider is a miss, or passed over.
 * @param tell Hears of each part that is missing or has no collider, and the others are
 *   given. Without it the first one throws.
 */
export function posedSolids(
  record: IModelRecord, parts: readonly IAutoMovieModelPart[], ids?: readonly string[], requireSolid: boolean = false,
  tell: (reason: string, id: string) => void = (reason) => {
  throw new RangeError(reason);
},
): IAutoMoviePhysicalShape[] {
  const selected = ids && new Set(posedParts(record, parts, ids, tell));
  const result: IAutoMoviePhysicalShape[] = [];
  for (const [index, part] of parts.entries()) {
    if (selected && !selected.has(part)) continue;
    const shapes = posedPartSolids(record, index, part);
    if (!shapes.length && requireSolid)
      tell(`Missing collider on ${part.id}`, part.id);
    for (const shape of shapes) result.push(shape);
  }
  return result;
}
