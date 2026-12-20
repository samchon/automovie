import type {
  IAutoMovieModelCavityRequest, IAutoMovieModelCavitySample, IAutoMovieModelReader,
  IAutoMoviePhysicalShape, IAutoMovieRigidTransform, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { familyFinding } from "../family/familyFinding";
import { preparePhysicalShapeGjkAdmitted } from "../physical-shape/gjk/preparePhysicalShapeGjkAdmitted";
import { preparePhysicalShapeSpan } from "../physical-shape-reads/preparePhysicalShapeSpan";
import { compose, of } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { modelSolidCore } from "./modelSolidCore";
import type { poseModel } from "./poseModel";
import { posedSolids } from "./posedSolids";

/** Measure the contents in the cavity's axes. Only a transfer needs the gate's swept clearance. */
export function modelCavity(
  record: IModelRecord, posed: ReturnType<ReturnType<typeof poseModel>>,
  state: IAutoMovieModelReader.IState, request: IAutoMovieModelCavityRequest,
): IAutoMovieModelCavitySample {
  const { id, load, transfer } = request;
  const site = posed.affordances.find((item) => item.id === id);
  if (site?.kind !== "cavity") throw new RangeError(`Missing cavity ${id}`);
  const { width, depth, height, gate } = site;
  if (!width || !height || !depth || Math.min(width, depth, height) <= 0)
    throw new RangeError(`Missing positive dimensions for ${id}`);
  if (!load.shapes.length) throw new RangeError(`No shapes for ${load.id}`);
  const joint = gate !== undefined ? record.joints.find((item) => item.id === gate) : undefined;
  if ((gate !== undefined || site.retention === "lid-closed") && !joint)
    throw new RangeError(`Missing gate of ${id}`);
  const closed = joint && state[joint.id]!.every((value) => value === 0);
  const parent: IAutoMovieTransform = frame(load.pose);
  const pose = { position: parent.translation, rotation: parent.rotation };
  const shapes: IAutoMoviePhysicalShape[] = load.shapes.map(admit);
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
  const issues: ModelIssues = new ModelIssues();
  for (const key of ["width", "depth", "height"] as const) {
    if (!Number.isFinite(room[key]) || (key === "height" ? !(floor >= 0) || (closed && room.height < 0) : room[key] < 0))
      issues.errors.push(familyFinding("model.cavity", "range", [id, key], load.id,
        `${load.id} exceeds the ${key} of ${id}.`, "Check the load dimensions and its cavity-local pose."));
  }
  if (issues.errors.length) throw issues;
  if (transfer && joint) {
    const links = new Set([joint.id]);
    const parts: string[] = [];
    for (const item of record.joints) {
      if (item.parent && links.has(item.parent)) links.add(item.id);
      if (links.has(item.id)) parts.push(...item.parts);
    }
    const gjk = preparePhysicalShapeGjkAdmitted();
    const obstacles = posedSolids(record, posed.parts, parts, true).map((shape) => gjk.admit(modelSolidCore(shape)));
    if (!obstacles.length) throw new RangeError(`Missing gate solids on ${joint.id}`);
    const start = compose(site.frame, parent);
    const offset = rotateVector(site.frame.rotation, transfer);
    for (const shape of shapes) {
      // Translation of a convex core spans exactly the hull of its two endpoint copies.
      const { points, radius } = modelSolidCore(shape, start);
      const path = gjk.admit({ points: [...points, ...points.map((p: IAutoMovieVector3) => add(p, offset))], radius });
      for (const obstacle of obstacles) {
        const bound = gjk.query(path, obstacle);
        if (!(bound.lower > 0)) return issues.fail("model.cavity", bound.upper <= 0 ? "contact" : "uncertain",
          [id, "gate"], `Cannot clear ${joint.id} while transferring ${load.id}.`, joint.id);
      }
    }
  }
  return { type: "cavity", room };

  function frame(raw: IAutoMovieRigidTransform): IAutoMovieTransform {
    return admitRigidTransform(of(raw.position, raw.rotation));
  }

  function admit(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
    if (shape.kind === "hull") {
      const hull = buildPhysicalHullFaces(shape.points, false);
      if (!hull.faces.length || hull.buried > hull.tolerance) throw new RangeError(`Invalid hull ${shape.id}`);
    } else if (shape.kind === "box" ? !Object.values(shape.halfExtents).every((v) => v > 0)
      : !(shape.radius > 0) || (shape.kind === "capsule" && !(shape.halfLength >= 0)))
      throw new RangeError(`Invalid dimensions for ${shape.id}`);
    const value = frame(shape.transform);
    return { ...shape, transform: { position: value.translation, rotation: value.rotation } };
  }
}
