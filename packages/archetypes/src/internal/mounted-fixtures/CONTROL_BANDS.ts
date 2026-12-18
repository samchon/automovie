import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";

/** The band of the free dimension. */
export const CONTROL_BANDS: Readonly<Record<"height", IAutoMovieModelBand>> = {
  height: AutoMovieArchetypeBand.metres(
    ADA_RANGES.reach.low,
    ADA_RANGES.reach.high,
    ADA_RANGES.reach.source,
  ),
};
