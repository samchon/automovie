import type {
  IAutoMovieModelGapRequest,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { gjkConvergenceGap } from "../physical-shape/gjk/gjkConvergenceGap";
import { preparePhysicalShapeGjkAdmitted } from "../physical-shape/gjk/preparePhysicalShapeGjkAdmitted";
import type { IModelRecord } from "./IModelRecord";
import { hasFaceContact } from "./hasFaceContact";
import { modelSolidCore } from "./modelSolidCore";
import type { poseModel } from "./poseModel";
import { posedSolids } from "./posedSolids";

// Reduce certified bounds across all cell pairs before deciding whether the
// minimum is resolved. An unrelated uncertain pair cannot hide proved contact.
export function modelGap(
  record: IModelRecord, posed: ReturnType<ReturnType<typeof poseModel>>, request: IAutoMovieModelGapRequest,
): number {
  const gjk = preparePhysicalShapeGjkAdmitted();
  const from = solids(request.from);
  const to = solids(request.to);
  let low: number = Infinity;
  let high: number = Infinity;
  for (const a of from) for (const b of to) {
    const { lower, upper } = gjk.query(a, b);
    if (upper <= 0) return 0;
    // A common core vertex witnesses contact even if the simplex was
    // degenerate. Compare coordinates exactly, including on grazing edges.
    if (lower <= 0 && a.points.some((p) => b.points.some((q) =>
      p.x === q.x && p.y === q.y && p.z === q.z))) return 0;
    if (lower <= 0 && hasFaceContact(a, b)) return 0;
    low = Math.min(low, Math.max(0, lower));
    high = Math.min(high, upper);
  }
  if (!(high >= low && high - low <= gjkConvergenceGap) || (low === 0 && high > 0))
    throw new RangeError("Uncertain posed clearance");
  return low + (high - low) / 2;

  function solids(ids: readonly string[]): AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid[] {
    const rows: AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid[] = [];
    for (const shape of posedSolids(record, posed.parts, ids, true)) {
      const row = gjk.admit(modelSolidCore(shape));
      if (!row) throw new RangeError(`Invalid solid for ${shape.id}`);
      rows.push(row);
    }
    return rows;
  }
}
