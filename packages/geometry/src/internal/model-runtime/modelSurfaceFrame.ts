import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { weldDistance } from "../mesh-topology/weldDistance";
import { preparePhysicalShapeNearest } from "../physical-shape-reads/preparePhysicalShapeNearest";
import { preparePhysicalShapeFrame } from "../physical-shape/frame/preparePhysicalShapeFrame";
import { compose, facing } from "../rigid-transforms/transform";
import { inverse, rotateVector } from "../rotation/quaternion";
import { add, cross, length, subtract } from "../vectors/vector3";
import { solidInterval } from "./solidInterval";

/** A nearest-point frame or the limiting entry/exit of the selected material cells. */
export function modelSurfaceFrame(
  forms: readonly IModelForm[], frame: IAutoMovieTransform, start: IAutoMovieVector3,
  direction?: IAutoMovieVector3, exit: boolean = false,
): IAutoMovieTransform {
  let best = exit ? -Infinity : Infinity;
  let tail = 0;
  let point: IAutoMovieVector3 | undefined;
  let normal: IAutoMovieVector3 | undefined;
  for (const form of forms) {
    if (!form.solid)
      throw new RangeError("Surface placement needs a physical form");
    const world = compose(frame, form.frame);
    const pose = { position: world.translation, rotation: world.rotation };
    if (!direction) {
      const hit = preparePhysicalShapeNearest(form.solid)(pose, start, start);
      if (hit.distance < 0 && forms.length > 1)
        throw new RangeError("An interior nearest point requires a single selected convex feature");
      if (Math.abs(hit.distance) < best) {
        best = Math.abs(hit.distance);
        point = hit.point;
        normal = hit.normal;
      }
      continue;
    }
    const placed = preparePhysicalShapeFrame(form.solid)(pose);
    const local = inverse(placed.rotation);
    const hit = solidInterval(
      form.solid,
      rotateVector(local, subtract(start, placed.centre)),
      rotateVector(local, direction),
    );
    if (!hit) continue;
    if (!exit && hit.enter < 0 && hit.exit > 0)
      throw new RangeError("A ray starting inside the selected material requires an exit");
    const t = exit ? hit.exit : hit.enter;
    // Ray exit on an unbounded half-space or division can be Infinity.
    const low = exit ? hit.exitTail : hit.enterTail;
    const order = t === best ? low - tail : t - best;
    if (t < 0 || Math.abs(t) === Infinity || (exit ? order <= 0 : order >= 0))
      continue;
    best = t;
    tail = low;
    point = add(placed.centre, rotateVector(placed.rotation, exit ? hit.exitPoint : hit.entryPoint));
    normal =
      rotateVector(placed.rotation, exit ? hit.exitNormal : hit.entryNormal);
  }
  if (!normal || !point)
    throw new RangeError("No forward material surface on the selected part");
  const along = rotateVector(frame.rotation, { x: 0, y: 1, z: 0 });
  return facing(
    point,
    normal,
    length(cross(along, normal)) > weldDistance(length(normal))
      ? along
      : rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }),
  );
}
