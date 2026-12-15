import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePram } from "../../vehicles/land/AutoMovieArchetypePram";
import { PRAM_BUGABOO_SOURCE } from "../wheeled-carriages/PRAM_BUGABOO_SOURCE";

/** The band of each free dimension. */
export const PRAM_BANDS: Readonly<
  Record<AutoMovieArchetypePram.Dimension, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    36.6 * AutoMovieArchetypeUnits.INCH,
    36.6 * AutoMovieArchetypeUnits.INCH,
    PRAM_BUGABOO_SOURCE,
  ),
  width: AutoMovieArchetypeBand.metres(
    23.6 * AutoMovieArchetypeUnits.INCH,
    23.6 * AutoMovieArchetypeUnits.INCH,
    PRAM_BUGABOO_SOURCE,
  ),
  handleHeight: AutoMovieArchetypeBand.metres(
    41.3 * AutoMovieArchetypeUnits.INCH,
    41.3 * AutoMovieArchetypeUnits.INCH,
    `${PRAM_BUGABOO_SOURCE}: its height open, the push bar's`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    22.9 * AutoMovieArchetypeUnits.POUND,
    27.8 * AutoMovieArchetypeUnits.POUND,
    PRAM_BUGABOO_SOURCE,
  ),
};
