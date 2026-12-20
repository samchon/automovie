import type {
  IAutoMovieModelGapRequest, IAutoMoviePhysicalShape, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import { gjkConvergenceGap } from "../physical-shape/gjk/gjkConvergenceGap";
import { preparePhysicalShapeGjkAdmitted } from "../physical-shape/gjk/preparePhysicalShapeGjkAdmitted";
import { readPhysicalBoxCorner } from "../physical-shape/pair/readPhysicalBoxCorner";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity, of } from "../rigid-transforms/transform";
import type { IModelRecord } from "./IModelRecord";
import { invertFrame } from "./invertFrame";
import type { poseModel } from "./poseModel";
import { posedParts } from "./posedParts";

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
    low = Math.min(low, Math.max(0, lower));
    high = Math.min(high, upper);
  }
  if (!(high >= low && high - low <= gjkConvergenceGap) || (low === 0 && high > 0))
    throw new RangeError("Uncertain posed clearance");
  return low + (high - low) / 2;

  function solids(ids: readonly string[]): AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid[] {
    const rows: AutoMovieGeometryPhysicsGjkTypes.IAdmittedSolid[] = [];
    for (const part of posedParts(record, posed.parts, ids)) {
      const rest = record.model.parts.find((p) => p.id === part.id)!;
      if (!Object.hasOwn(record.solids, part.id) || !record.solids[part.id]!.length)
        throw new RangeError(`No solid for ${part.id}`);
      const delta = part === rest ? identity() : compose(part.transform ?? identity(), invertFrame(rest.transform ?? identity()));
      for (const shape of record.solids[part.id]!) {
        const row = gjk.admit(core(shape, delta));
        if (!row) throw new RangeError(`Invalid solid for ${part.id}`);
        rows.push(row);
      }
    }
    return rows;
  }

  function core(shape: IAutoMoviePhysicalShape, delta: IAutoMovieTransform): AutoMovieGeometryPhysicsGjkTypes.ISolid {
    const frame = compose(delta, of(shape.transform.position, shape.transform.rotation));
    const point = preparePoint({ position: frame.translation, rotation: frame.rotation });
    switch (shape.kind) {
      case "sphere": return { points: [frame.translation], radius: shape.radius };
      case "capsule": return { points: [
        point({ x: 0, y: -shape.halfLength, z: 0 }), point({ x: 0, y: shape.halfLength, z: 0 }),
      ], radius: shape.radius };
      case "box": return { points: Array.from({ length: 8 }, (_: unknown, i: number): IAutoMovieVector3 =>
        point(readPhysicalBoxCorner(shape.halfExtents, i))), radius: 0 };
      case "hull": return { points: shape.points.map(point), radius: 0 };
    }
  }
}
