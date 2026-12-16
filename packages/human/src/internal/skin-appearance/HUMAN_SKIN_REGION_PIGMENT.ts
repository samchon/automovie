import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";

/**
 * Regional variation of the identity's pigmentation, applied as multipliers so
 * zero melanin stays zero and the eumelanin share is kept.
 *
 * - `palm`, the glabrous skin of palms and soles: melanin times 0.2.
 *   ESTIMATE from the roughly fivefold lower melanocyte density of
 *   palmoplantar skin (Yamaguchi et al. 2004, J. Cell Biol.
 *   165(2):275-285), assuming melanin scales with that density.
 * - `lip`, the vermilion: melanin times 0.5 and blood times 4. Own: chosen so
 *   the thin, vascular vermilion reads redder than the cheek. No measured lip
 *   chromophore fractions were used.
 */
export const HUMAN_SKIN_REGION_PIGMENT: Readonly<
  Record<"lip" | "palm", IHumanSkinRegionPigment>
> = {
  lip: { melanin: 0.5, haemoglobin: 4 },
  palm: { melanin: 0.2, haemoglobin: 1 },
};
