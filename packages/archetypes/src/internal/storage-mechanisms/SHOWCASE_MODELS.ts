import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShowcase } from "../../furniture/AutoMovieArchetypeShowcase";
import type { IShowcaseModelFigures } from "./IShowcaseModelFigures";

/**
 * Recorded Econoco Full Vision length and mass pairs in SI units.
 * The 48 inch model weighs 170 pounds and the 70 inch model weighs
 * 190 pounds. The 48 inch entry is the seedless default.
 *
 * @see https://www.econoco.com/media/contentmanager/content/brochure/Showcases_and_Counters_-_2025_1.pdf
 */
export const SHOWCASE_MODELS: Readonly<
  Record<AutoMovieArchetypeShowcase.Model, Readonly<IShowcaseModelFigures>>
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
