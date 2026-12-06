import type { IAutoMovieVector3 } from "@automovie/interface";

import { DEG2RAD } from "../../rotation/quaternion";
import { cross, scale } from "../../vectors/vector3";

/** Shift a revolute column to the goal with world-aligned axes. */
export function column(
  axis: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  // Pinocchio b4a22836a550 (BSD-2-Clause), getFrameJacobian and
  // translateJointJacobian, include/pinocchio/src/algorithm/{frames,jacobian}.hxx.
  // LOCAL_WORLD_ALIGNED shifts the linear part by -p × w. A revolute
  // column at the world origin is o × w (spatial/motion-dense.hxx,
  // se3Action_impl), so the point column is w × (p - o).
  // A transported direction uses the same angular column without translation.
  return scale(
    cross(axis, offset),
    DEG2RAD,
  );
}
