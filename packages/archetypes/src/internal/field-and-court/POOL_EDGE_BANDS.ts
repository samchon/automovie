import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { POOL_EDGE_FR_SOURCE } from "./POOL_EDGE_FR_SOURCE";
import { POOL_EDGE_WALL } from "./POOL_EDGE_WALL";

/** The band of each free pool edge dimension, by kind. */
export const POOL_EDGE_BANDS: Readonly<
  Record<
    AutoMovieArchetypePoolEdge.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypePoolEdge.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  deckEdge: {
    ...POOL_EDGE_WALL,
  },
  startingPlatform: {
    ...POOL_EDGE_WALL,
    platformHeight: AutoMovieArchetypeBand.metres(
      0.5,
      0.75,
      `${POOL_EDGE_FR_SOURCE} FR 2.7: the platform 0.5 to 0.75 m above the water`,
    ),
    platformSize: AutoMovieArchetypeBand.metres(
      0.5,
      0.5,
      `${POOL_EDGE_FR_SOURCE} FR 2.7: the top at least 0.5 x 0.5 m; the model takes the least`,
    ),
    slope: AutoMovieArchetypeBand.of(
      "degrees",
      0,
      10,
      `${POOL_EDGE_FR_SOURCE} FR 2.7: the slope not more than 10 degrees`,
    ),
  },
};
