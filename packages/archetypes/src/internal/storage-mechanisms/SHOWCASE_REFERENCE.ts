import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";

/**
 * The sizes of a showcase that its model does not fix, until its author states
 * others. All but the first two are estimated.
 *
 * @reference Econoco, Showcases and Counters brochure, 2025, Full Vision cases,
 *   https://www.econoco.com/media/contentmanager/content/brochure/Showcases_and_Counters_-_2025_1.pdf:
 *   20 in deep and 38 in high.
 */
export const SHOWCASE_REFERENCE: Readonly<
  Record<Exclude<AutoMovieArchetypeShowcase.Dimension, "length" | "mass">, number>
> = {
  height: 38 * AutoMovieArchetypeUnits.INCH,
  depth: 20 * AutoMovieArchetypeUnits.INCH,
  base: 0.1,
  post: 0.025,
  glass: 0.006,
  shelfDepth: 0.35,
  overlap: 0.05,
  trackGap: 0.004,
  slotWidth: 0.02,
  slotHeight: 0.08,
  slotInset: 0.03,
};
