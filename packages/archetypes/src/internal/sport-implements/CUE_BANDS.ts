import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCue } from "../../models/sport/equipment/AutoMovieArchetypeCue";
import { CUE_LENGTH_SOURCE } from "./CUE_LENGTH_SOURCE";
import { CUE_WEIGHT_SOURCE } from "./CUE_WEIGHT_SOURCE";

/** The band of each cue dimension no butt or shaft gives. */
export const CUE_BANDS: Readonly<
  Partial<Record<Exclude<AutoMovieArchetypeCue.Dimension, "butt" | "tip">, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(
    58 * AutoMovieArchetypeUnits.INCH,
    58 * AutoMovieArchetypeUnits.INCH,
    CUE_LENGTH_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    18 * AutoMovieArchetypeUnits.OUNCE,
    21 * AutoMovieArchetypeUnits.OUNCE,
    CUE_WEIGHT_SOURCE,
  ),
};
