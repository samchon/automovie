import type { IHumanSkinRegionPigment } from "./IHumanSkinRegionPigment";

/**
 * Regional variation of the identity's pigmentation, applied as multipliers so
 * zero melanin stays zero and the eumelanin share is kept.
 *
 * - `palm`, the glabrous skin of palms and soles: melanin times 0.2.
 *   ESTIMATE from the roughly fivefold lower melanocyte density of
 *   palmoplantar skin (Yamaguchi et al. 2004, J. Cell Biol.
 *   165(2):275-285), assuming melanin scales with that density.
 * - `flush`, the cheeks, nose and ears at their reddest. ESTIMATE, so that the
 *   face stands above the arm by about the measured redness of
 *   `weighHumanFaceTone`.
 * - `tan`, a patch of the uneven skin with the most melanin. ESTIMATE.
 * - `nail`, the bed seen through the plate, without a pigmented epidermis.
 *   ESTIMATE.
 * - `edge`, the free edge of a nail. It has no bed behind it, and the blood of
 *   the fingertip shows weakly through a short one. ESTIMATE.
 *
 * The vermilion has no entry. Fitting measured lip colours by chromophores gave
 * no plausible fractions, so `HUMAN_LIP_REFLECTANCE` scales the colour itself.
 * `HUMAN_SHADE_REFLECTANCE` does the same under the eye, where enough blood to
 * darken the skin as measured would redden it several times too much.
 */
export const HUMAN_SKIN_REGION_PIGMENT: Readonly<
  Record<"edge" | "flush" | "nail" | "palm" | "tan", IHumanSkinRegionPigment>
> = {
  palm: { melanin: 0.2, haemoglobin: 1 },
  flush: { melanin: 1, haemoglobin: 1.8 },
  tan: { melanin: 1.4, haemoglobin: 1 },
  nail: { melanin: 0.15, haemoglobin: 1.5 },
  edge: { melanin: 0.1, haemoglobin: 0.3 },
};
