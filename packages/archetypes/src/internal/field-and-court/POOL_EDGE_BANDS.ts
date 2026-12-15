import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypePoolEdge } from "../../sport/field/AutoMovieArchetypePoolEdge";
import { POOL_EDGE_FR_SOURCE } from "./POOL_EDGE_FR_SOURCE";
import { POOL_EDGE_WALL } from "./POOL_EDGE_WALL";

/** The band of each free pool edge dimension, by kind. */
export const POOL_EDGE_BANDS: Readonly<
  Record<
    AutoMovieArchetypePoolEdge.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypePoolEdge.Dimension, IAutoMovieArchetypeBand>>
    >
  >
> = {
  deckEdge: {
    ...POOL_EDGE_WALL,
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3000,
      6000,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: a concrete wall segment of this size`,
      true,
    ),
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
    gripHeight: AutoMovieArchetypeBand.metres(
      0.3,
      0.41,
      `${POOL_EDGE_FR_SOURCE} FR 2.7: backstroke grips 0.3 to 0.6 m above the water, parallel to the end wall and not protruding beyond it; the model keeps them under the least platform's front, 0.5 m less half its 0.5 m top's fall at 10 degrees and the 0.04 m slab`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3050,
      6100,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: a concrete wall segment with a platform of some 50 to 100 kg`,
      true,
    ),
  },
};
