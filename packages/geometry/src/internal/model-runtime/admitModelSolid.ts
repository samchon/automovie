import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { admitRigidTransform } from "../articulated-rig/admitRigidTransform";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { of } from "../rigid-transforms/transform";

export function admitModelSolid(
  shape: IAutoMoviePhysicalShape,
): IAutoMoviePhysicalShape {
  if (shape.kind === "hull") {
    const hull = buildPhysicalHullFaces(shape.points, false);
    if (!hull.faces.length || hull.buried > hull.tolerance)
      throw new RangeError(`Invalid hull ${shape.id}`);
  } else if (shape.kind === "box" ? !Object.values(shape.halfExtents).every((
    v,
  ) => v > 0)
    : shape.radius <= 0 || (shape.kind === "capsule" && shape.halfLength < 0))
    throw new RangeError(`Invalid dimensions for ${shape.id}`);
  const value = admitRigidTransform(
    of(shape.transform.position, shape.transform.rotation),
  );
  return {
    ...shape,
    transform: { position: value.translation, rotation: value.rotation },
  };
}
