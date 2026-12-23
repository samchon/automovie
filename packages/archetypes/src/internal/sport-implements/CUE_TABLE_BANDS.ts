import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { CUE_TABLE_BALL } from "./CUE_TABLE_BALL";
import { CUE_TABLE_MOUTH } from "./CUE_TABLE_MOUTH";
import { CUE_TABLE_WPA_SOURCE } from "./CUE_TABLE_WPA_SOURCE";

/** The band of each cue table dimension. */
export const CUE_TABLE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeCueTable.Dimension, IAutoMovieModelBand>>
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
  ballDiameter: AutoMovieArchetypeBand.metres(
    CUE_TABLE_BALL,
    CUE_TABLE_BALL + 0.005 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  mouth: AutoMovieArchetypeBand.metres(
    CUE_TABLE_MOUTH.corner,
    CUE_TABLE_MOUTH.corner + 0.125 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  sideMouth: AutoMovieArchetypeBand.metres(
    CUE_TABLE_MOUTH.side,
    CUE_TABLE_MOUTH.side + 0.125 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
  rail: AutoMovieArchetypeBand.metres(
    4 * AutoMovieArchetypeUnits.INCH,
    7.5 * AutoMovieArchetypeUnits.INCH,
    CUE_TABLE_WPA_SOURCE,
  ),
};
