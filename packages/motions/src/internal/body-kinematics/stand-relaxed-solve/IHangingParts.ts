import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  IHumanDigitColliderPlacement,
} from "../../hand-kinematics/IHumanDigitColliderPlacement";
import type {
  PlaceHumanDigitColliders,
} from "../../hand-kinematics/PlaceHumanDigitColliders";

/**
 * The first candidate's carried and still parts.
 */
export interface IHangingParts {
  /**
   * The upper arms and every bone below them.
   */
  carried: readonly AutoMovieHumanoidBone[];

  /**
   * The colliders the upper arms do not carry, placed once.
   */
  still: readonly IHumanDigitColliderPlacement[];
  placeCarried: PlaceHumanDigitColliders;

  /**
   * Every collider of the first candidate.
   */
  placed: IHumanDigitColliderPlacement[];
  clearance:
    | ((shoulders: IAutoMovieResolvedBones) => boolean | undefined)
    | undefined;
}
