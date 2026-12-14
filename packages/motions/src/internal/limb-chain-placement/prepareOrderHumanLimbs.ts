import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { humanLimbOrderOwner as owner } from "./humanLimbOrderOwner";
import { orderHumanLimbs } from "./orderHumanLimbs";

/**
 * Prepare the fixed humanoid attachment groups before fitting current goals.
 */
export function prepareOrderHumanLimbs(): (
  limbs: IAutoMovieMotionHumanPosture["limbs"],
) => AutoMovieHumanLimb[] {
  const owners: number[] = [];
  for (const [bone, index] of Object.entries(AutoMovieCoreBoneIndex))
    owners[index] = owner(bone as AutoMovieHumanoidBone);
  function ownerOf(bone: AutoMovieHumanoidBone): number {
    return owners[AutoMovieCoreBoneIndex[bone]] ?? owner(bone);
  }
  return (limbs) => orderHumanLimbs(limbs, ownerOf);
}
