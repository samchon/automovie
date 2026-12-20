import type {
  IAutoMovieJointAxes,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const refusedOnUse = SharedKinematics.refusedOnUse;
const prepareDecomposeJointRotation = SharedKinematics.prepareDecomposeJointRotation;

/*
 * Prepare one bone's reading on its axes, rest frame and domain; a basis that
 * refuses refuses that bone's own rotations alone.
 */
export function prepareJointReader(
  axes: IAutoMovieJointAxes | undefined,
  frame: IAutoMovieRestFrame | undefined,
  domain: IAutoMovieJointRotationDomain | undefined,
): (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles {
  return refusedOnUse<
    (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles
  >(
    axes,
    "decomposeJointRotation axes",
    (): ((q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles) =>
      prepareDecomposeJointRotation(
        axes,
        frame,
        domain,
      ),
    (
      refuse: () => never,
    ): ((q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles) => refuse,
  );
}
