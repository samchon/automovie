import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { DOUBLE_SCULL_HULL_SOURCE } from "./DOUBLE_SCULL_HULL_SOURCE";
import { DOUBLE_SCULL_OARS_SOURCE } from "./DOUBLE_SCULL_OARS_SOURCE";
import { DOUBLE_SCULL_RIG_SOURCE } from "./DOUBLE_SCULL_RIG_SOURCE";

/** The read shell's length and beam and the read scull's length and mass. */
export const DOUBLE_SCULL_BANDS: Readonly<
  Record<"length" | "beam" | "oarLength" | "oarMass", IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(9.4, 9.4, DOUBLE_SCULL_HULL_SOURCE),
  beam: AutoMovieArchetypeBand.metres(0.33, 0.33, DOUBLE_SCULL_HULL_SOURCE),
  oarLength: AutoMovieArchetypeBand.metres(
    2.9,
    2.9,
    `${DOUBLE_SCULL_OARS_SOURCE}; rigged to ${DOUBLE_SCULL_RIG_SOURCE}`,
  ),
  oarMass: AutoMovieArchetypeBand.of("kg", 1.41, 1.41, DOUBLE_SCULL_OARS_SOURCE),
};
