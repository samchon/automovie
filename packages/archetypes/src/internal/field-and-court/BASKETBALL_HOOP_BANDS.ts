import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { GOAL_FIBA_SOURCE } from "../sport-implements/GOAL_FIBA_SOURCE";

/** The sizes the rules give a basketball hoop. */
export const BASKETBALL_HOOP_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeBasketballHoop.Dimension, IAutoMovieModelBand>>
> = {
  width: AutoMovieArchetypeBand.metres(
    1.8,
    1.8,
    `${GOAL_FIBA_SOURCE}: the backboard`,
  ),
  board: AutoMovieArchetypeBand.metres(
    1.05,
    1.05,
    `${GOAL_FIBA_SOURCE}: the backboard`,
  ),
  thickness: AutoMovieArchetypeBand.metres(0.0118, 0.0135, GOAL_FIBA_SOURCE),
  height: AutoMovieArchetypeBand.metres(
    3.05,
    3.05,
    `${GOAL_FIBA_SOURCE}: the ring's top`,
  ),
  ring: AutoMovieArchetypeBand.metres(
    0.45,
    0.459,
    `${GOAL_FIBA_SOURCE}: inside diameter`,
  ),
  bar: AutoMovieArchetypeBand.metres(
    0.016,
    0.02,
    `${GOAL_FIBA_SOURCE}: the ring's metal`,
  ),
  offset: AutoMovieArchetypeBand.metres(0.151, 0.151, GOAL_FIBA_SOURCE),
};
