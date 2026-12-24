import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { GOAL_ITF_SOURCE } from "../sport-implements/GOAL_ITF_SOURCE";

/** The sizes the rules give a tennis net. */
export const TENNIS_NET_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeTennisNet.Dimension, IAutoMovieModelBand>>
> = {
  width: AutoMovieArchetypeBand.metres(
    10.97,
    10.97,
    `${GOAL_ITF_SOURCE}: the doubles court`,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.914,
    0.914,
    `${GOAL_ITF_SOURCE}: at the centre`,
  ),
  post: AutoMovieArchetypeBand.metres(
    1.07,
    1.07,
    `${GOAL_ITF_SOURCE}: at the posts`,
  ),
  offset: AutoMovieArchetypeBand.metres(0.914, 0.914, GOAL_ITF_SOURCE),
  bar: AutoMovieArchetypeBand.metres(
    0.15,
    0.15,
    `${GOAL_ITF_SOURCE}: the post; the model takes the limit`,
  ),
};
