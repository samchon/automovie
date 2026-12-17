import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadBackProfileAt } from "../head-back-profile/humanHeadBackProfileAt";
import { humanHeadVaultBackProfile } from "./humanHeadVaultBackProfile";

/**
 * The cranium's back apex behind its centre at a height: the median back
 * template from the neck ring over its horizontal-tangent reference.
 * The production caliper closes the actual emitted source's maximum
 * chord, rather than requiring its maximizer to stand at that reference.
 */
export function humanHeadVaultCranialBack(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  return plan.centre -
    humanHeadBackProfileAt(humanHeadVaultBackProfile(plan), y);
}
