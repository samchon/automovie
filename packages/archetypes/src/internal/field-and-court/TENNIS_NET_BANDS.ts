import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";

/**
 * The tennis net read.
 */
const GOAL_ITF_SOURCE: string = "ITF Rules of Tennis 2026, Rule 1: doubles court 10.97 m wide; net 1.07 m at the posts and 0.914 m at the centre; posts' centres 0.914 m outside the doubles court, at most 15 cm square and 2.5 cm above the net cord; cord at most 0.8 cm; band 5 to 6.35 cm deep (https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf)";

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
