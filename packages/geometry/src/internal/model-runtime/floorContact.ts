import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { axis, compose, facing } from "../rigid-transforms/transform";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { cross, dot, subtract } from "../vectors/vector3";
import { NoFloorContact } from "./NoFloorContact";
import { modelSolidCore } from "./modelSolidCore";

/** Solve the vertical component of Rodrigues' formula for every corner before choosing the first. */
export function floorContact(
  frame: IAutoMovieTransform, forms: readonly IModelForm[], about: IAutoMovieTransform, most: number = 360,
): IAutoMovieTransform {
  if (!(most > 0 && most <= 360)) throw new RangeError("Invalid floor turn");
  const direction = axis(about, "x");
  let first: number = Infinity;
  let corner: IAutoMovieVector3 | undefined;
  const period: number = Math.PI * 2;
  for (const form of forms) {
    if (!form.solid || form.solid.kind === "sphere" || form.solid.kind === "capsule")
      throw new RangeError("A corner contact needs a faceted solid");
    const placed = compose(frame, form.frame);
    const point = preparePoint({ position: placed.translation, rotation: placed.rotation });
    for (const local of modelSolidCore(form.solid).points) {
      const p = point(local);
      const arm = subtract(p, about.translation);
      const axial = direction.y * dot(direction, arm);
      const a = arm.y - axial;
      const b = cross(direction, arm).y;
      const c = -about.translation.y - axial;
      const radius = Math.hypot(a, b);
      if (p.y < 0) throw new RangeError("The resting part already crosses the floor");
      if (p.y === 0) { corner = p; first = 0; break; }
      if (Math.abs(c) > radius || !radius) continue;
      const phase = Math.atan2(b, a);
      const offset = Math.acos(c / radius);
      for (const root of [phase - offset, phase + offset]) {
        const angle = (root < 0 ? root + period : root) * (180 / Math.PI);
        if (angle <= most && angle < first) { corner = p; first = angle; }
      }
    }
  }
  if (!corner) throw new NoFloorContact("No corner reaches the floor in the declared turn");
  const out = rotateVector(prepareAxisAngle(direction)(-first), { x: 0, y: -1, z: 0 });
  return facing(corner, out, direction);
}
