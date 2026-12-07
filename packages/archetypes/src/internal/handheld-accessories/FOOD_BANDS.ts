import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeFood } from "../../props/AutoMovieArchetypeFood";
import { FOOD_BREAD_SOURCE } from "../tableware-geometry/FOOD_BREAD_SOURCE";
import { FOOD_DRUMSTICK_SHAPE_SOURCE } from "../tableware-geometry/FOOD_DRUMSTICK_SHAPE_SOURCE";
import { FOOD_DRUMSTICK_SOURCE } from "../tableware-geometry/FOOD_DRUMSTICK_SOURCE";
import { FOOD_ESTIMATES } from "./FOOD_ESTIMATES";

/** The band of each free dimension, by kind. */
export const FOOD_BANDS: Readonly<
  Record<
    AutoMovieArchetypeFood.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeFood.Dimension, IAutoMovieArchetypeBand>>>
  >
> = {
  bread: {
    length: AutoMovieArchetypeBand.metres(
      8.5 * AutoMovieArchetypeUnits.INCH,
      14.75 * AutoMovieArchetypeUnits.INCH,
      FOOD_BREAD_SOURCE,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      4.25 * AutoMovieArchetypeUnits.INCH,
      4.5 * AutoMovieArchetypeUnits.INCH,
      FOOD_BREAD_SOURCE,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      2.75 * AutoMovieArchetypeUnits.INCH,
      4.25 * AutoMovieArchetypeUnits.INCH,
      FOOD_BREAD_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      AutoMovieArchetypeUnits.POUND,
      32 * AutoMovieArchetypeUnits.OUNCE,
      FOOD_BREAD_SOURCE,
      true,
    ),
  },
  apple: {},
  drumstick: {
    length: AutoMovieArchetypeBand.metres(
      FOOD_ESTIMATES.length,
      FOOD_ESTIMATES.length,
      FOOD_DRUMSTICK_SHAPE_SOURCE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      FOOD_ESTIMATES.diameter,
      FOOD_ESTIMATES.diameter,
      FOOD_DRUMSTICK_SHAPE_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.13,
      0.13,
      FOOD_DRUMSTICK_SOURCE,
    ),
  },
};
