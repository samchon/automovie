import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { HUMAN_LIMB_ORDER_OWNERS as OWNERS } from "./HUMAN_LIMB_ORDER_OWNERS";

/**
 * The limb a bone belongs to, by the limbs' order; -1 when it belongs to none.
 */
function owner(bone: AutoMovieHumanoidBone): number {
  return OWNERS.findIndex(({ bones }): boolean => bones.test(bone));
}

export { owner as humanLimbOrderOwner };
