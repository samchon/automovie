import type {
  IAutoMovieModelCavityRequest,
  IAutoMovieModelCavitySample,
  IAutoMovieModelReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";
import { preparePhysicalShapeGjkAdmitted } from "../physical-shape/gjk/preparePhysicalShapeGjkAdmitted";
import { compose, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import type { ModelIssues } from "./ModelIssues";
import { admitModelSolid } from "./admitModelSolid";
import { modelSolidCore } from "./modelSolidCore";
import type { poseModel } from "./poseModel";
import { posedSolids } from "./posedSolids";

/**
 * Measure the contents in the cavity's axes. Only a transfer needs the gate's swept
 * clearance. The room is given for a load that stands out of the cavity too, negative
 * where it does, and what does not fit or pass is told beside it.
 */
export function modelCavity(
  record: IModelRecord, posed: ReturnType<ReturnType<typeof poseModel>>,
  state: IAutoMovieModelReader.IState, request: IAutoMovieModelCavityRequest, issues: ModelIssues,
): IAutoMovieModelCavitySample {
  const { id, load, transfer } = request;
  const site = posed.affordances.find((item) => item.id === id);
  if (site?.kind !== "cavity") throw new RangeError(`Missing cavity ${id}`);
  const { width, depth, height, gate } = site;
  if (!width || !height || !depth || Math.min(width, depth, height) <= 0)
    throw new RangeError(`Missing positive dimensions for ${id}`);
  if (!load.shapes.length) throw new RangeError(`No shapes for ${load.id}`);
  const joint = gate !== undefined
    ? record.joints.find((item) => item.id === gate)
    : undefined;
  // Nothing closes a cavity whose gate is not there.
  if ((gate !== undefined || site.retention === "lid-closed") && !joint)
    issues.tell("model.cavity", "reference", ["id"], `Missing gate of ${id}`, gate ?? null);
  const closed = joint && state[joint.id]!.every((value) => value === 0);
  const parent: IAutoMovieTransform = frame(load.pose);
  const pose = { position: parent.translation, rotation: parent.rotation };
  const shapes: IAutoMoviePhysicalShape[] = load.shapes.flatMap((shape, i) =>
    issues.attempt("model.cavity", ["load", "shapes", i], () => admitModelSolid(shape)) ?? []);
  const room = { width: Infinity, height: Infinity, depth: Infinity };
  let floor: number = Infinity;
  for (const shape of shapes) {
    const project = preparePhysicalShapeSpan(shape);
    const [x0, x1] = project(pose, { x: 1, y: 0, z: 0 });
    const [z0, z1] = project(pose, { x: 0, y: 0, z: 1 });
    const [y0, y1] = project(pose, { x: 0, y: 1, z: 0 });
    room.width = Math.min(room.width, width / 2 + x0, width / 2 - x1);
    room.depth = Math.min(room.depth, depth / 2 + z0, depth / 2 - z1);
    room.height = Math.min(room.height, height - y1);
    floor = Math.min(floor, y0);
  }
  // Own span projection can overflow binary64 or leave the initial Infinity sentinel.
  if (
    [room.width, room.depth, room.height].some((value) => Math.abs(value) === Infinity)
  )
    throw new RangeError(`No shape of ${load.id} could be measured in ${id}`);
  for (const key of ["width", "depth", "height"] as const)
    if (
      key === "height" ? floor < 0 || (closed && room.height < 0) : room[key] < 0
    )
      issues.tell("model.cavity", "range", [id, key], `${load.id} exceeds the ${key} of ${id}.`, load.id);
  if (transfer && joint) {
    const links = new Set([joint.id]);
    const parts: string[] = [];
    for (const item of record.joints) {
      if (item.parent && links.has(item.parent)) links.add(item.id);
      if (links.has(item.id)) parts.push(...item.parts);
    }
    const gjk = preparePhysicalShapeGjkAdmitted();
    const lost = (reason: string, part: string): void =>
      issues.tell("model.cavity", "reference", [id, "gate"], reason, part);
    const obstacles = posedSolids(record, posed.parts, parts, true, lost).map(
      (shape) => gjk.admit(modelSolidCore(shape)),
    );
    if (!obstacles.length) lost(`Missing gate solids on ${joint.id}`, joint.id);
    const start = compose(site.frame, parent);
    const offset = rotateVector(site.frame.rotation, transfer);
    let met: "contact" | "uncertain" | null = null;
    for (const shape of shapes) {
      // Translation of a convex core spans exactly the hull of its two endpoint copies.
      const { points, radius } = modelSolidCore(shape, start);
      const path = gjk.admit({
        points: [
          ...points,
          ...points.map((p: IAutoMovieVector3) => add(p, offset)),
        ],
        radius,
      });
      for (const obstacle of obstacles) {
        const bound = gjk.query(path, obstacle);
        if (bound.upper <= 0) met = "contact";
        else if (bound.lower <= 0) met ??= "uncertain";
      }
    }
    if (met) issues.tell("model.cavity", met, [id, "gate"],
      `Cannot clear ${joint.id} while transferring ${load.id}.`, joint.id);
  }
  return { type: "cavity", room };

  function frame(raw: IAutoMovieRigidTransform): IAutoMovieTransform {
    return admitRigidTransform(of(raw.position, raw.rotation));
  }
}
