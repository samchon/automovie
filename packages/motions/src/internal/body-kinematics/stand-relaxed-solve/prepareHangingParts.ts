import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type {
  IHumanDigitColliderPlacement,
} from "../../hand-kinematics/IHumanDigitColliderPlacement";
import type {
  PlaceHumanDigitColliders,
} from "../../hand-kinematics/PlaceHumanDigitColliders";
import type {
  prepareHumanDigitColliders,
} from "../../hand-kinematics/prepareHumanDigitColliders";
import {
  prepareHumanDigitHanging,
} from "../../hand-kinematics/prepareHumanDigitHanging";
import type { IHangingParts } from "./IHangingParts";
import { below } from "./below";

/**
 * The first candidate split into the bones the upper arms carry and the rest:
 * the rest's colliders placed once, the carried ones' placement, and the
 * digits' hanging clearance.
 */
export function prepareHangingParts(
  body: IAutoMovieMotionHumanBody,
  digits: ReturnType<typeof prepareHumanDigitColliders>,
): (bones: IAutoMovieResolvedBones) => IHangingParts {
  const carried: readonly AutoMovieHumanoidBone[] = below(body, [
    "leftUpperArm",
    "rightUpperArm",
  ]);
  const placeCarried: PlaceHumanDigitColliders = digits(carried);
  const placeStill: PlaceHumanDigitColliders = digits(
    [...body.colliders.bones].filter(
      (bone: AutoMovieHumanoidBone): boolean => !carried.includes(bone),
    ),
  );
  const left: readonly AutoMovieHumanoidBone[] = below(body, ["leftUpperArm"]);
  const right: readonly AutoMovieHumanoidBone[] = below(body, [
    "rightUpperArm",
  ]);
  const clearanceOf: ReturnType<typeof prepareHumanDigitHanging> =
    prepareHumanDigitHanging(body, left, right);
  return (bones: IAutoMovieResolvedBones): IHangingParts => {
    const still: readonly IHumanDigitColliderPlacement[] = placeStill(bones);
    const placed: IHumanDigitColliderPlacement[] = [
      ...still,
      ...placeCarried(bones),
    ];
    return {
      carried,
      still,
      placeCarried,
      placed,
      clearance: clearanceOf(bones, placed),
    };
  };
}
