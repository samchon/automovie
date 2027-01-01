import type { AutoMovieArchetypeBasketballHoop } from "../../../templates/sport/AutoMovieArchetypeBasketballHoop";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { BASKETBALL_HOOP_GOAL_FIBA_SOURCE } from "./BASKETBALL_HOOP_GOAL_FIBA_SOURCE";

export const BASKETBALL_HOOP_BANDS: Readonly<Partial<Record<AutoMovieArchetypeBasketballHoop.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 1.8, { ...BASKETBALL_HOOP_GOAL_FIBA_SOURCE, reads: `${BASKETBALL_HOOP_GOAL_FIBA_SOURCE.reads}; the backboard` }),
  board: AutoMovieArchetypeDraw.value("m", 1.05, { ...BASKETBALL_HOOP_GOAL_FIBA_SOURCE, reads: `${BASKETBALL_HOOP_GOAL_FIBA_SOURCE.reads}; the backboard` }),
  thickness: AutoMovieArchetypeDraw.band("m", 0.0118, 0.0135, BASKETBALL_HOOP_GOAL_FIBA_SOURCE),
  height: AutoMovieArchetypeDraw.value("m", 3.05, { ...BASKETBALL_HOOP_GOAL_FIBA_SOURCE, reads: `${BASKETBALL_HOOP_GOAL_FIBA_SOURCE.reads}; the ring's top` }),
  ring: AutoMovieArchetypeDraw.band("m", 0.45, 0.459, { ...BASKETBALL_HOOP_GOAL_FIBA_SOURCE, reads: `${BASKETBALL_HOOP_GOAL_FIBA_SOURCE.reads}; inside diameter` }),
  bar: AutoMovieArchetypeDraw.band("m", 0.016, 0.02, { ...BASKETBALL_HOOP_GOAL_FIBA_SOURCE, reads: `${BASKETBALL_HOOP_GOAL_FIBA_SOURCE.reads}; the ring's metal` }),
  offset: AutoMovieArchetypeDraw.value("m", 0.151, BASKETBALL_HOOP_GOAL_FIBA_SOURCE),
};
