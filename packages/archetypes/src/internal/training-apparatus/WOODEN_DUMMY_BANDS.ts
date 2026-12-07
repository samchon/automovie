import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWoodenDummy } from "../../gym/AutoMovieArchetypeWoodenDummy";
import { WOODEN_DUMMY_LISTINGS_SOURCE } from "./WOODEN_DUMMY_LISTINGS_SOURCE";

/** The band of each wooden dummy dimension. */
export const WOODEN_DUMMY_BANDS: Readonly<
  Record<AutoMovieArchetypeWoodenDummy.Dimension, IAutoMovieArchetypeBand>
> = {
  height: AutoMovieArchetypeBand.metres(
    55 * AutoMovieArchetypeUnits.INCH,
    60 * AutoMovieArchetypeUnits.INCH,
    WOODEN_DUMMY_LISTINGS_SOURCE,
    true,
  ),
  diameter: AutoMovieArchetypeBand.metres(
    8 * AutoMovieArchetypeUnits.INCH,
    9 * AutoMovieArchetypeUnits.INCH,
    WOODEN_DUMMY_LISTINGS_SOURCE,
    true,
  ),
  arm: AutoMovieArchetypeBand.metres(
    0.295,
    12 * AutoMovieArchetypeUnits.INCH,
    WOODEN_DUMMY_LISTINGS_SOURCE,
    true,
  ),
  leg: AutoMovieArchetypeBand.metres(
    25 * AutoMovieArchetypeUnits.INCH,
    25 * AutoMovieArchetypeUnits.INCH,
    WOODEN_DUMMY_LISTINGS_SOURCE,
    true,
  ),
  shoulder: AutoMovieArchetypeBand.metres(
    1.2,
    1.4,
    "provisional: a trainee's shoulder height, which the listings leave to the stand",
    true,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    25,
    45,
    "provisional: no listing read gives a mass",
    true,
  ),
};
