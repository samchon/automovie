import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";

/**
 * Each board's figures, metres: Lost Driver 2.0 size
 * chart, 5'10 x 18.75 x 2.36 in, 6'0 x 19.18 x 2.40 in, 6'2 x 19.50 x 2.50 in
 * (https://lostsurfboards.com/surfboards/driver/).
 */
export const SURFBOARD_MODELS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeSurfboard.Model, "specimen">,
    Readonly<Partial<Record<AutoMovieArchetypeSurfboard.Dimension, number>>>
  >
> = {
  "5'10": {
    length: 70 * AutoMovieArchetypeUnits.INCH,
    width: 18.75 * AutoMovieArchetypeUnits.INCH,
    thickness: 2.36 * AutoMovieArchetypeUnits.INCH,
  },
  "6'0": {
    length: 72 * AutoMovieArchetypeUnits.INCH,
    width: 19.18 * AutoMovieArchetypeUnits.INCH,
    thickness: 2.4 * AutoMovieArchetypeUnits.INCH,
  },
  "6'2": {
    length: 74 * AutoMovieArchetypeUnits.INCH,
    width: 19.5 * AutoMovieArchetypeUnits.INCH,
    thickness: 2.5 * AutoMovieArchetypeUnits.INCH,
  },
};
