import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";

/**
 * Showcases by length and mass.
 *
 * @reference Econoco, Showcases and Counters brochure, 2025, Full Vision cases,
 *   https://www.econoco.com/media/contentmanager/content/brochure/Showcases_and_Counters_-_2025_1.pdf:
 *   the length and the weight of both models.
 */
export const SHOWCASE_MODELS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeShowcase.Model, "specimen">,
    Readonly<Record<"length" | "mass", number>>
  >
> = {
  "PW/SC482": {
    length: 48 * AutoMovieArchetypeUnits.INCH,
    mass: 170 * AutoMovieArchetypeUnits.POUND,
  },
  "PW/SC702": {
    length: 70 * AutoMovieArchetypeUnits.INCH,
    mass: 190 * AutoMovieArchetypeUnits.POUND,
  },
};
