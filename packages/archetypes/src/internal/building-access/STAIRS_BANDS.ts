import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { STAIRS_ADA } from "./STAIRS_ADA";
import { STAIRS_IBC } from "./STAIRS_IBC";
import { STAIRS_STEPS } from "./STAIRS_STEPS";

export const STAIRS_BANDS: Readonly<
  Record<"steps" | "riser" | "railHeight" | "railDiameter", IAutoMovieModelBand>
> = {
  steps: {
    ...AutoMovieArchetypeBand.of(
      "",
      2,
      STAIRS_STEPS,
      `a flight has 2 to ${STAIRS_STEPS} risers between landings; a taller rise joins flights with landings`,
    ),
    whole: true,
  },
  riser: AutoMovieArchetypeBand.metres(
    0.102,
    0.178,
    `${STAIRS_IBC} 1011.5.2, risers 4 to 7 in (102 to 178 mm); ${STAIRS_ADA} 504.2 agrees`,
  ),
  railHeight: AutoMovieArchetypeBand.metres(
    0.865,
    0.965,
    `${STAIRS_ADA} 505.4, gripping surface 34 to 38 in (865 to 965 mm) above the nosings; ${STAIRS_IBC} 1014.2 agrees`,
  ),
  railDiameter: AutoMovieArchetypeBand.metres(
    0.032,
    0.051,
    `${STAIRS_ADA} 505.7.1, circular gripping surface 1-1/4 to 2 in (32 to 51 mm)`,
  ),
};
