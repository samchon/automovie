import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeCueTable } from "../../sport/court/AutoMovieArchetypeCueTable";
import { CUE_TABLE_WPA_SOURCE } from "./CUE_TABLE_WPA_SOURCE";

/** The band of each cue table dimension. */
export const CUE_TABLE_BANDS: Readonly<
  Record<AutoMovieArchetypeCueTable.Dimension, IAutoMovieArchetypeBand>
> = {
  width: AutoMovieArchetypeBand.metres(
    50 * AutoMovieArchetypeUnits.INCH,
    50.125 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  length: AutoMovieArchetypeBand.metres(
    100 * AutoMovieArchetypeUnits.INCH,
    100.125 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  height: AutoMovieArchetypeBand.metres(
    29.25 * AutoMovieArchetypeUnits.INCH,
    31 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  nose: AutoMovieArchetypeBand.of("", 0.625, 0.645, CUE_TABLE_WPA_SOURCE),
  rail: AutoMovieArchetypeBand.metres(
    4 * AutoMovieArchetypeUnits.INCH,
    7.5 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    300,
    450,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
