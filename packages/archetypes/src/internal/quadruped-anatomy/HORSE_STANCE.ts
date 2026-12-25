import type { IQuadrupedProportionsStance } from "./IQuadrupedProportionsStance";

/**
 * The horse's standing bone directions, degrees from straight down toward the front. All
 * of them are estimates.
 */
export const HORSE_STANCE: Readonly<IQuadrupedProportionsStance> = {
  fore: [-46.5, 0, 0, 32.6],
  hind: [25, -35, 0, 32.6],
};
