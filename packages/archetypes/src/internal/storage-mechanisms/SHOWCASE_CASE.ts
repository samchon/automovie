import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IShowcaseCase } from "./IShowcaseCase";

/**
 * A Full Vision showcase's depth and height, metres, the same for both models:
 * the sheet's "20" deep x 38" high".
 */
export const SHOWCASE_CASE: Readonly<IShowcaseCase> = {
  depth: 20 * AutoMovieArchetypeUnits.INCH,
  height: 38 * AutoMovieArchetypeUnits.INCH,
};
