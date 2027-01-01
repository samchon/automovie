import type { AutoMovieArchetypeVolleyballNet } from "../../../templates/sport/AutoMovieArchetypeVolleyballNet";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { VOLLEYBALL_NET_GOAL_FIVB_SOURCE } from "./VOLLEYBALL_NET_GOAL_FIVB_SOURCE";

export const VOLLEYBALL_NET_BANDS: Readonly<Partial<Record<AutoMovieArchetypeVolleyballNet.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.band("m", 9.5, 10, { ...VOLLEYBALL_NET_GOAL_FIVB_SOURCE, reads: `${VOLLEYBALL_NET_GOAL_FIVB_SOURCE.reads}; the net's length` }),
  board: AutoMovieArchetypeDraw.value("m", 1, { ...VOLLEYBALL_NET_GOAL_FIVB_SOURCE, reads: `${VOLLEYBALL_NET_GOAL_FIVB_SOURCE.reads}; the net's width` }),
  offset: AutoMovieArchetypeDraw.band("m", 0.5, 1, { ...VOLLEYBALL_NET_GOAL_FIVB_SOURCE, reads: `${VOLLEYBALL_NET_GOAL_FIVB_SOURCE.reads}; posts outside the side lines` }),
  post: AutoMovieArchetypeDraw.value("m", 2.55, VOLLEYBALL_NET_GOAL_FIVB_SOURCE),
};
