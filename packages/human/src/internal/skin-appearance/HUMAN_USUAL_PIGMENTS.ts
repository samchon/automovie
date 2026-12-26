import type { HumanSkinPigments } from "./HumanSkinPigments";

/**
 * Pigments of a skin that states none.
 *
 * - Melanin: Own, inside the 0.013 to 0.063 fraction Jacques (1998) measured in
 *   lightly pigmented adults.
 * - Eumelanin share and haemoglobin: ESTIMATE.
 */
export const HUMAN_USUAL_PIGMENTS: HumanSkinPigments = {
  melanin: 0.025,
  eumelaninShare: 0.6,
  haemoglobin: 0.02,
};
