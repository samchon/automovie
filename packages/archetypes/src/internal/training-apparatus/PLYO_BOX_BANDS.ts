import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePlyoBox } from "../../gym/AutoMovieArchetypePlyoBox";
import { PLYO_BOX_BOX } from "../load-models/PLYO_BOX_BOX";

/** The band of each plyometric box dimension, by kind. */
export const PLYO_BOX_BANDS: Readonly<
  Record<
    AutoMovieArchetypePlyoBox.Kind,
    Readonly<Record<AutoMovieArchetypePlyoBox.Dimension, IAutoMovieArchetypeBand>>
  >
> = {
  wood: {
    height: AutoMovieArchetypeBand.metres(
      20 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      PLYO_BOX_BOX,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      20 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      PLYO_BOX_BOX,
      true,
    ),
    depth: AutoMovieArchetypeBand.metres(
      20 * AutoMovieArchetypeUnits.INCH,
      30 * AutoMovieArchetypeUnits.INCH,
      PLYO_BOX_BOX,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      15,
      25,
      "an estimate of a plywood box of that size; no maker's sheet was read",
      true,
    ),
  },
};
