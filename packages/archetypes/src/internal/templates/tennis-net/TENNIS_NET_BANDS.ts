import type { AutoMovieArchetypeTennisNet } from "../../../templates/sport/AutoMovieArchetypeTennisNet";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { TENNIS_NET_GOAL_ITF_SOURCE } from "./TENNIS_NET_GOAL_ITF_SOURCE";

export const TENNIS_NET_BANDS: Readonly<Partial<Record<AutoMovieArchetypeTennisNet.Dimension, IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 10.97, { ...TENNIS_NET_GOAL_ITF_SOURCE, reads: `${TENNIS_NET_GOAL_ITF_SOURCE.reads}; the doubles court` }),
  height: AutoMovieArchetypeDraw.value("m", 0.914, { ...TENNIS_NET_GOAL_ITF_SOURCE, reads: `${TENNIS_NET_GOAL_ITF_SOURCE.reads}; at the centre` }),
  post: AutoMovieArchetypeDraw.value("m", 1.07, { ...TENNIS_NET_GOAL_ITF_SOURCE, reads: `${TENNIS_NET_GOAL_ITF_SOURCE.reads}; at the posts` }),
  offset: AutoMovieArchetypeDraw.value("m", 0.914, TENNIS_NET_GOAL_ITF_SOURCE),
  bar: AutoMovieArchetypeDraw.value("m", 0.15, { ...TENNIS_NET_GOAL_ITF_SOURCE, reads: `${TENNIS_NET_GOAL_ITF_SOURCE.reads}; the post; the model takes the limit` }),
};
