import type {
  IAutoMovieModelGapRequest,
} from "@automovie/interface";

import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import { createSeparation } from "../shape-separation/createSeparation";
import { createSeparationWorkspace } from "../shape-separation/createSeparationWorkspace";
import { separateCores } from "../shape-separation/separateCores";
import type { IModelRecord } from "./IModelRecord";
import type { IPlacedCore } from "./IPlacedCore";
import type { ModelIssues } from "./ModelIssues";
import type { poseModel } from "./poseModel";
import { posedCores } from "./posedCores";
import type { prepareModelCores } from "./prepareModelCores";
import { touchDistance } from "./touchDistance";

/**
 * Measure the least clearance between two sets of posed parts, or zero where any two of
 * them meet. A part that has nothing to measure is told and left out.
 */
export function modelGap(
  record: IModelRecord,
  cores: ReturnType<typeof prepareModelCores>,
  posed: ReturnType<ReturnType<typeof poseModel>>,
  request: IAutoMovieModelGapRequest,
  issues: ModelIssues,
  partIndex?: ReadonlyMap<string, number>,
  featureIndex?: ReadonlyMap<string, readonly string[]>,
): number {
  const from: readonly IPlacedCore[] = solids("from");
  const to: readonly IPlacedCore[] = solids("to");
  if (!from.length || !to.length)
    throw new RangeError("No clearance could be measured between the two sets of parts");
  const work: ISeparationWorkspace = createSeparationWorkspace(
    [...from, ...to].map(({ core }) => core),
  );
  const found: ISeparation = createSeparation();
  let least: number = Infinity;
  for (const a of from) for (const b of to) {
    if (
      !separateCores(a.core, a.place, 0, b.core, b.place, 0, least, work, found)
    )
      continue;
    if (found.distance <= touchDistance(a, b)) return 0;
    least = found.distance;
  }
  return least;

  function solids(side: "from" | "to"): readonly IPlacedCore[] {
    const ids: readonly string[] = request[side];
    return posedCores(
      record,
      cores,
      posed,
      ids,
      (reason, id) =>
        issues.tell(
          "model.reader",
          "reference",
          ids.includes(id) ? [side, ids.indexOf(id)] : [side],
          reason,
          id,
        ),
      issues,
      partIndex,
      featureIndex,
    );
  }
}
