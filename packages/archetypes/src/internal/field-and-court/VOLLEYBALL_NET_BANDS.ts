import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { GOAL_FIVB_SOURCE } from "../sport-implements/GOAL_FIVB_SOURCE";

/** The sizes the rules give a volleyball net. */
export const VOLLEYBALL_NET_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeVolleyballNet.Dimension, IAutoMovieModelBand>>
> = {
  width: AutoMovieArchetypeBand.metres(
    9.5,
    10,
    `${GOAL_FIVB_SOURCE}: the net's length; the side bands 9 m apart, as 9.50 m less two 25 cm or 10 m less two 50 cm`,
  ),
  board: AutoMovieArchetypeBand.metres(
    1,
    1,
    `${GOAL_FIVB_SOURCE}: the net's width`,
  ),
  offset: AutoMovieArchetypeBand.metres(
    0.5,
    1,
    `${GOAL_FIVB_SOURCE}: posts outside the side lines`,
  ),
  post: AutoMovieArchetypeBand.metres(2.55, 2.55, GOAL_FIVB_SOURCE),
};
