import type {
  IAutoMovieModelGapRequest,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { preparePhysicalShapeGjkAdmitted } from "../physical-shape/gjk/preparePhysicalShapeGjkAdmitted";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { modelSolidCore } from "./modelSolidCore";
import type { poseModel } from "./poseModel";
import { posedSolids } from "./posedSolids";

/**
 * Measure the least clearance between two sets of posed parts. Certified bounds are
 * reduced across all cell pairs before deciding whether the minimum is resolved, so an
 * unrelated uncertain pair cannot hide proved contact. A part that has nothing to measure
 * is told and left out, and a clearance known only between two bounds is told and given
 * as their middle.
 */
export function modelGap(
  record: IModelRecord, posed: ReturnType<ReturnType<typeof poseModel>>, request: IAutoMovieModelGapRequest,
  issues: ModelIssues,
): number {
  const gjk = preparePhysicalShapeGjkAdmitted();
  const from = solids("from");
  const to = solids("to");
  let low: number = Infinity;
  let high: number = Infinity;
  for (const a of from) for (const b of to) {
    const { lower, upper } = gjk.query(a, b);
    if (upper <= 0) return 0;
    // Parts laid on one another touch in one place that each reaches through
    // its own rounded coordinates.
    if (lower <= 0 && upper <= placeWeldDistance([...a.points, ...b.points]))
      return 0;
    low = Math.min(low, Math.max(0, lower));
    high = Math.min(high, upper);
  }
  if (high === Infinity)
    throw new RangeError("No clearance could be measured between the two sets of parts");
  const metres: number = low + (high - low) / 2;
  if (high < low || high - low > PLACEMENT_ACCURACY || (low === 0 && high > 0))
    issues.tell("model.reader", "uncertain", [], `Uncertain posed clearance between ${low} m and ${high} m`, metres);
  return metres;

  function solids(
    side: "from" | "to",
  ): AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid[] {
    const ids: readonly string[] = request[side];
    const tell = (reason: string, id: string): void => issues.tell(
      "model.reader",
      "reference",
      ids.includes(id) ? [side, ids.indexOf(id)] : [side],
      reason,
      id,
    );
    return posedSolids(record, posed.parts, ids, true, tell).flatMap((
      shape,
    ) => {
      const row = gjk.admit(modelSolidCore(shape));
      if (!row)
        issues.tell("model.reader", "range", [side], `Invalid solid for ${shape.id}`, shape.id);
      return row ?? [];
    });
  }
}
