import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";

/**
 * Regional variation of the identity's pigmentation, applied as multipliers so
 * zero melanin stays zero and the eumelanin share is kept.
 *
 * - `palm`, the glabrous skin of palms and soles: melanin times 0.2.
 *   ESTIMATE from the roughly fivefold lower melanocyte density of
 *   palmoplantar skin (Yamaguchi et al. 2004, J. Cell Biol.
 *   165(2):275-285), assuming melanin scales with that density.
 *
 * The vermilion has no entry. Fitting measured lip colours by chromophores gave
 * no plausible fractions, so `HUMAN_LIP_REFLECTANCE` scales the colour itself.
 */
export const HUMAN_SKIN_REGION_PIGMENT: Readonly<
  Record<"palm", IHumanSkinRegionPigment>
> = {
  palm: { melanin: 0.2, haemoglobin: 1 },
};
