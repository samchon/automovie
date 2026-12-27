import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IModelRecord } from "./IModelRecord";
import type { IPlacedCore } from "./IPlacedCore";
import { posedParts } from "./posedParts";
import type { prepareModelCores } from "./prepareModelCores";

/**
 * Place the solids of named parts, in the model's drawing order.
 *
 * @param tell Hears of each part that is missing or has no collider, and the others are given.
 */
export function posedCores(
  record: IModelRecord, cores: ReturnType<typeof prepareModelCores>, parts: readonly IAutoMovieModelPart[],
  ids: readonly string[], tell: (reason: string, id: string) => void,
): readonly IPlacedCore[] {
  const selected: Set<IAutoMovieModelPart> = new Set(
    posedParts(record, parts, ids, tell),
  );
  const result: IPlacedCore[] = [];
  for (const [index, part] of parts.entries()) {
    if (!selected.has(part)) continue;
    const placed: readonly IPlacedCore[] = cores(index, part);
    if (placed.length === 0) tell(`Missing collider on ${part.id}`, part.id);
    result.push(...placed);
  }
  return result;
}
