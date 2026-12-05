import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { IAutoMovieHumanBindingLimb } from "@automovie/interface";

/**
 * A limb's length.
 *
 * @returns Distance from its start to its end, metres.
 */
export function humanLimbCapsuleLength(limb: IAutoMovieHumanBindingLimb): number {
  return Math.hypot(...AutoMovieEngineSolidVector.sub(limb.to, limb.from));
}
