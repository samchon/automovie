import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { POOL_EDGE_FR_SOURCE } from "./POOL_EDGE_FR_SOURCE";

/**
 * The bands every segment shares.
 */
export const POOL_EDGE_WALL: Readonly<
  Partial<
    Record<AutoMovieArchetypePoolEdge.Dimension, IAutoMovieModelBand>
  >
> = {
  width: AutoMovieArchetypeBand.metres(
    2.5,
    2.5,
    `${POOL_EDGE_FR_SOURCE} FR 2.5: lanes at least 2.5 m wide; the model takes the least`,
  ),
  freeboard: AutoMovieArchetypeBand.metres(
    0.3,
    0.3,
    `${POOL_EDGE_FR_SOURCE} FR 2.4.3 and FR 2.15: the end wall to 0.3 m above the water for the touch panels`,
  ),
  poolDepth: AutoMovieArchetypeBand.metres(
    1.35,
    1.35,
    `${POOL_EDGE_FR_SOURCE} FR 2.3: at least 1.35 m where starting platforms stand; the model takes the least`,
  ),
  ledgeDepth: AutoMovieArchetypeBand.metres(
    1.2,
    1.2,
    `${POOL_EDGE_FR_SOURCE} FR 2.4.2: rest ledges not less than 1.2 m below the water; the model takes the least`,
  ),
  ledgeWidth: AutoMovieArchetypeBand.metres(
    0.1,
    0.15,
    `${POOL_EDGE_FR_SOURCE} FR 2.4.2: rest ledges 0.1 to 0.15 m wide`,
  ),
};
