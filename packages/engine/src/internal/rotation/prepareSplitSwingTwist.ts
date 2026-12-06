import type {
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { identity } from "./quaternion/identity";
import { inverse } from "./quaternion/inverse";
import { multiply } from "./quaternion/multiply";
import { normalize } from "./quaternion/normalize";
import { prepareSwingTwistProjection } from "./prepareSwingTwistProjection";

/**
 * Prepare the split of rotations into a twist about a given axis and the swing
 * that is left, `q = swing * twist`, the swing-twist decomposition.
 *
 * The twist is the rotation's vector part projected on the axis together with
 * its scalar part, renormalised (Dobrowolski 2015, "Swing-twist decomposition
 * in Clifford algebra", arXiv:1506.05481), and the swing is `q * twist^-1`, a
 * rotation whose axis is perpendicular to the given one. When the rotation is a
 * half turn about an axis perpendicular to the given one, the projection
 * vanishes and the twist is undefined; this returns the identity twist and the
 * whole rotation as swing, the convention the joint code relies on, since any
 * twist then gives the same swing magnitude.
 * Parameter axis: The twist axis, in the same frame as the rotation; need not be
 * unit length.
 * Returns: A reader of the swing and the twist of a unit quaternion, unit
 * quaternions with `rotation = swing * twist`.
 */
export function prepareSplitSwingTwist(
  axis: IAutoMovieVector3,
): (rotation: IAutoMovieQuaternion) => IAutoMovieSwingTwistResult {
  const project: (
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion | null = prepareSwingTwistProjection(axis);
  return (rotation: IAutoMovieQuaternion): IAutoMovieSwingTwistResult => {
    const twist: IAutoMovieQuaternion | null = project(rotation);
    // A half turn about a perpendicular axis projects to nothing: no twist is defined.
    if (twist === null)
      return {
        swing: { ...rotation },
        twist: identity(),
      };
    return {
      swing: normalize(
        multiply(
          rotation,
          inverse(twist),
        ),
      ),
      twist,
    };
  };
}
