import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeLectern } from "../../furniture/AutoMovieArchetypeLectern";
import { LECTERN_SAFCO } from "./LECTERN_SAFCO";

/**
 * Fixed reading width, depth, rear height and slope, with a provisional empty
 * mass interval.
 */
export const LECTERN_BANDS: Readonly<
  Record<AutoMovieArchetypeLectern.Dimension, IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    23 * AutoMovieArchetypeUnits.INCH,
    23 * AutoMovieArchetypeUnits.INCH,
    LECTERN_SAFCO,
  ),
  depth: AutoMovieArchetypeBand.metres(
    15.75 * AutoMovieArchetypeUnits.INCH,
    15.75 * AutoMovieArchetypeUnits.INCH,
    LECTERN_SAFCO,
  ),
  height: AutoMovieArchetypeBand.metres(
    46 * AutoMovieArchetypeUnits.INCH,
    46 * AutoMovieArchetypeUnits.INCH,
    LECTERN_SAFCO,
  ),
  slope: AutoMovieArchetypeBand.of("degrees", 15, 15, LECTERN_SAFCO),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    15,
    30,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
