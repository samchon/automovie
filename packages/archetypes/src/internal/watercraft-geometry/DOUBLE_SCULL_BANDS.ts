import type { IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { together } from "../authored-measures/together";
import { DOUBLE_SCULL_HULL_SOURCE } from "./DOUBLE_SCULL_HULL_SOURCE";
import { DOUBLE_SCULL_OARS_SOURCE } from "./DOUBLE_SCULL_OARS_SOURCE";
import { DOUBLE_SCULL_RIG_SOURCE } from "./DOUBLE_SCULL_RIG_SOURCE";

/** The read shell's length and beam and the read scull's length and mass. */
export const DOUBLE_SCULL_BANDS: Readonly<
  Record<"length" | "beam" | "oarLength" | "oarMass", IAutoMovieModelValue>
> = {
  length: AutoMovieArchetypeBand.value("m", 9.4, DOUBLE_SCULL_HULL_SOURCE),
  beam: AutoMovieArchetypeBand.value("m", 0.33, DOUBLE_SCULL_HULL_SOURCE),
  oarLength: AutoMovieArchetypeBand.value(
    "m",
    2.9,
    together(DOUBLE_SCULL_OARS_SOURCE, DOUBLE_SCULL_RIG_SOURCE),
  ),
  oarMass: AutoMovieArchetypeBand.value("kg", 1.41, DOUBLE_SCULL_OARS_SOURCE),
};
