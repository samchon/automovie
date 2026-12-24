import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";

const normalize = AutoMovieGeometryQuaternion.normalize;

/**
 * Admit source or composed rigid data before normalizing its nonzero
 * quaternion. A scale that frames were composed into is one within the
 * tolerance of a unit, and is given back as one.
 */
export function admitRigidTransform(
  raw: IAutoMovieTransform,
): IAutoMovieTransform {
  const point: IAutoMovieTransform["translation"] = raw.translation;
  const turn: IAutoMovieQuaternion = raw.rotation;
  const translation: IAutoMovieTransform["translation"] = {
    x: point.x,
    y: point.y,
    z: point.z,
  };
  const rotation: IAutoMovieQuaternion = {
    x: turn.x,
    y: turn.y,
    z: turn.z,
    w: turn.w,
  };
  for (const axis of ["x", "y", "z"] as const)
    if (!(Math.abs(raw.scale[axis] - 1) <= UNIT_TOLERANCE))
      throw new RangeError("Articulated transforms need unit scale");
  if (
    Math.max(
      Math.abs(rotation.x),
      Math.abs(rotation.y),
      Math.abs(rotation.z),
      Math.abs(rotation.w),
    ) === 0
  )
    throw new RangeError("Articulated rotations need a nonzero quaternion");
  return {
    translation,
    rotation: normalize(rotation),
    scale: { x: 1, y: 1, z: 1 },
  };
}
