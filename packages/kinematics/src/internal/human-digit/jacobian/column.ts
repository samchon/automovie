import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;
const cross = AutoMovieGeometryVector3.cross;
const scale = AutoMovieGeometryVector3.scale;

/** Shift a revolute column to the goal with world-aligned axes. */
export function column(
  axis: IAutoMovieVector3,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  // Pinocchio b4a22836a550 (BSD-2-Clause), getFrameJacobian and
  // translateJointJacobian, include/pinocchio/src/algorithm/{frames,jacobian}.hxx.
  // See jacobian.hxx:238-247 and unittest/frames.cpp:400-405.
  // LOCAL_WORLD_ALIGNED shifts the linear part by -p × w. A revolute
  // column at the world origin is o × w (spatial/motion-dense.hxx,
  // se3Action_impl), so the point column is w × (p - o).
  // A transported direction uses the same angular column without translation.
  return scale(cross(axis, offset), DEG2RAD);
}
