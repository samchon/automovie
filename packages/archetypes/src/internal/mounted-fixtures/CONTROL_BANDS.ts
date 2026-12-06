import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";

/** The band of the free dimension. */
export const CONTROL_BANDS: Readonly<Record<"height", IAutoMovieArchetypeBand>> = {
  height: AutoMovieArchetypeBand.metres(
    ADA_RANGES.reach.low,
    ADA_RANGES.reach.high,
    ADA_RANGES.reach.source,
  ),
};
