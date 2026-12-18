import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { ADA_RANGES } from "../building-access/ADA_RANGES";
import { ELEVATOR_ADA_SOURCE } from "./ELEVATOR_ADA_SOURCE";
import { ELEVATOR_CALL_SOURCE } from "./ELEVATOR_CALL_SOURCE";

/** The band of each free dimension. */
export const ELEVATOR_BANDS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeElevator.Dimension, "height" | "doorHeight">,
    IAutoMovieModelBand
  >
> = {
  width: AutoMovieArchetypeBand.metres(2.03, 2.03, ELEVATOR_ADA_SOURCE),
  depth: AutoMovieArchetypeBand.metres(1.37, 1.37, ELEVATOR_ADA_SOURCE),
  returnDepth: AutoMovieArchetypeBand.metres(1.295, 1.295, ELEVATOR_ADA_SOURCE),
  door: AutoMovieArchetypeBand.metres(1.049, 1.065, ELEVATOR_ADA_SOURCE),
  callHeight: AutoMovieArchetypeBand.metres(
    ADA_RANGES.reach.low,
    ADA_RANGES.reach.high,
    ELEVATOR_CALL_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    500,
    1000,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
