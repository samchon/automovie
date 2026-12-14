import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";

/** Prepare the product of the three axis factors in the basis's order. */
export function prepareComposeJointFactors(
  basis: IAutoMovieJointAxes,
): (
  flexion: IAutoMovieQuaternion,
  abduction: IAutoMovieQuaternion,
  twist: IAutoMovieQuaternion,
) => IAutoMovieQuaternion {
  if (basis.rotationOrder === "flexion-abduction-twist")
    return (
      flexion: IAutoMovieQuaternion,
      abduction: IAutoMovieQuaternion,
      twist: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => multiply(flexion, multiply(abduction, twist));
  return basis.twistPlacement === "distal"
    ? (
        flexion: IAutoMovieQuaternion,
        abduction: IAutoMovieQuaternion,
        twist: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => multiply(abduction, multiply(flexion, twist))
    : (
        flexion: IAutoMovieQuaternion,
        abduction: IAutoMovieQuaternion,
        twist: IAutoMovieQuaternion,
      ): IAutoMovieQuaternion => multiply(twist, multiply(abduction, flexion));
}
