import { AutoMovieEngineBoneIndex } from "@automovie/engine";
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
  for (const [bone, index] of Object.entries(AutoMovieEngineBoneIndex))
    owners[index] = owner(bone as AutoMovieHumanoidBone);
  function ownerOf(bone: AutoMovieHumanoidBone): number {
    return owners[AutoMovieEngineBoneIndex[bone]] ?? owner(bone);
  }
  return (limbs) => orderHumanLimbs(limbs, ownerOf);
}
