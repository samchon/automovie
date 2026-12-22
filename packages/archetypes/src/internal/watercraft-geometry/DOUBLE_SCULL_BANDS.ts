import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { DOUBLE_SCULL_HULL_SOURCE } from "./DOUBLE_SCULL_HULL_SOURCE";
import { DOUBLE_SCULL_OARS_SOURCE } from "./DOUBLE_SCULL_OARS_SOURCE";
import { DOUBLE_SCULL_RIG_SOURCE } from "./DOUBLE_SCULL_RIG_SOURCE";
import { DOUBLE_SCULL_WEIGHT_SOURCE } from "./DOUBLE_SCULL_WEIGHT_SOURCE";

/** Fixed hull and oar dimensions and the mass including four sculls. */
export const DOUBLE_SCULL_BANDS: Readonly<
  Record<AutoMovieArchetypeDoubleScull.Dimension, IAutoMovieModelBand>
> = {
  length: AutoMovieArchetypeBand.metres(9.4, 9.4, DOUBLE_SCULL_HULL_SOURCE),
  beam: AutoMovieArchetypeBand.metres(0.33, 0.33, DOUBLE_SCULL_HULL_SOURCE),
  oarLength: AutoMovieArchetypeBand.metres(
    2.9,
    2.9,
    `${DOUBLE_SCULL_OARS_SOURCE}; rigged to ${DOUBLE_SCULL_RIG_SOURCE}`,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    27 + 4 * 1.41,
    27 + 4 * 1.41,
    `${DOUBLE_SCULL_WEIGHT_SOURCE}; plus four 1.41 kg sculls (${DOUBLE_SCULL_OARS_SOURCE})`,
  ),
};
