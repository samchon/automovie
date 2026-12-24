import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicsGjkTypes } from "../../physics/collision/AutoMovieGeometryPhysicsGjkTypes";
import type { IModelForm } from "../model-form/IModelForm";
import { modelSolidCore } from "../model-runtime/modelSolidCore";
import { compose } from "../rigid-transforms/transform";
import type { IClearanceSolid } from "./IClearanceSolid";

export function clearanceSolid(
  name: string, placement: IAutoMovieTransform, form: Pick<IModelForm, "solid" | "frame">,
): IClearanceSolid {
  const { solid } = form;
  if (!solid)
    throw new RangeError(`Clearance requires a convex solid on ${name}`);
  for (const key of ["x", "y", "z"] as const)
    if (placement.scale[key] !== 1 || form.frame.scale[key] !== 1)
      throw new RangeError(`Clearance requires a rigid placement on ${name}`);
  const frame: IAutoMovieTransform = compose(placement, form.frame);
  const core: AutoMovieGeometryPhysicsGjkTypes.ISolid = modelSolidCore(
    solid,
    frame,
  );
  const min: IAutoMovieVector3 = { x: Infinity, y: Infinity, z: Infinity };
  const max: IAutoMovieVector3 = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const point of core.points)
    for (const key of ["x", "y", "z"] as const) {
      min[key] = Math.min(min[key], point[key]);
      max[key] = Math.max(max[key], point[key]);
    }
  // Own solid frame transform can overflow binary64 on extreme placements.
  if (
    core.radius < 0 ||
    core.radius === Infinity ||
    Math.abs(min.x) === Infinity ||
    Math.abs(min.y) === Infinity ||
    Math.abs(min.z) === Infinity ||
    Math.abs(max.x) === Infinity ||
    Math.abs(max.y) === Infinity ||
    Math.abs(max.z) === Infinity
  )
    throw new RangeError(`Unrepresentable clearance solid on ${name}`);
  // Model forms store their solid in form-local coordinates. Keep the box
  // transform as well as its corners for exact separating-axis sweeps.
  return { name, min, max, ...core, ...(solid.kind === "box" && {
    box: { ...solid, transform: { position: frame.translation, rotation: frame.rotation } },
  }) };
}
