import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * Place a rig's joints in model space from the clinical angles of a pose.
 *
 * A joint turns about the axes its own rig declares. The clinical angle of a
 * joint at rest need not be zero, as for a hanging arm, so the angles are read
 * against the same rest calibration that motion compilation uses.
 *
 * @param joints Joints to return, or every joint when omitted.
 */
export function prepareRigPose(
  skeleton: IAutoMovieSkeleton,
  joints?: readonly IAutoMovieBone["bone"][],
): (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] {
  // @todo `IAutoMovieBone` declares its axes but not its rest calibration, and
  // a rig may omit the axes. Once the model compiler writes both into every
  // rig, drop these two tables and read the rig alone.
  return AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    skeleton,
    AutoMovieGeometryHumanoidJointAxes,
    AutoMovieHumanoidRestFrame,
    undefined,
    joints,
  );
}
