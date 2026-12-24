import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";
import { ELEVATOR_ADA_SOURCE } from "./ELEVATOR_ADA_SOURCE";
import { ELEVATOR_CALL_SOURCE } from "./ELEVATOR_CALL_SOURCE";

/** The published range of each dimension that has one, drawn when it is not stated. */
export const ELEVATOR_BANDS: Readonly<
  Record<"door" | "callHeight", IAutoMovieModelBand>
> = {
  door: AutoMovieArchetypeBand.metres(1.049, 1.065, ELEVATOR_ADA_SOURCE),
  callHeight: AutoMovieArchetypeBand.metres(
    ADA_RANGES.reach.low,
    ADA_RANGES.reach.high,
    ELEVATOR_CALL_SOURCE,
  ),
};
