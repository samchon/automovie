import type {
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { noted } from "../authored-measures/noted";

/**
 * The tennis net read.
 */
const GOAL_ITF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "ITF Rules of Tennis 2026, Rule 1",
  address: "https://www.world.tennis/media/7221/2026-rules-of-tennis-english.pdf",
  reads: "doubles court 10.97 m wide; net 1.07 m at the posts and 0.914 m at the centre; posts' centres 0.914 m outside the doubles court, at most 15 cm square and 2.5 cm above the net cord; cord at most 0.8 cm; band 5 to 6.35 cm deep",
};

/** The sizes the rules give a tennis net. */
export const TENNIS_NET_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeTennisNet.Dimension, IAutoMovieModelValue>>
> = {
  width: AutoMovieArchetypeBand.value(
    "m",
    10.97,
    noted(GOAL_ITF_SOURCE, "the doubles court"),
  ),
  height: AutoMovieArchetypeBand.value(
    "m",
    0.914,
    noted(GOAL_ITF_SOURCE, "at the centre"),
  ),
  post: AutoMovieArchetypeBand.value(
    "m",
    1.07,
    noted(GOAL_ITF_SOURCE, "at the posts"),
  ),
  offset: AutoMovieArchetypeBand.value("m", 0.914, GOAL_ITF_SOURCE),
  bar: AutoMovieArchetypeBand.value(
    "m",
    0.15,
    noted(GOAL_ITF_SOURCE, "the post; the model takes the limit"),
  ),
};
