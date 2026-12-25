import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { JUMP_PIT_RULES_SOURCE } from "./JUMP_PIT_RULES_SOURCE";

type Bands = Readonly<
  Partial<Record<AutoMovieArchetypeJumpPit.Dimension, IAutoMovieModelBand>>
>;

/** The board and the sand's width, which both events share. */
const SHARED: Bands = {
  boardLength: AutoMovieArchetypeBand.metres(1.21, 1.23, JUMP_PIT_RULES_SOURCE),
  boardWidth: AutoMovieArchetypeBand.metres(0.198, 0.202, JUMP_PIT_RULES_SOURCE),
  width: AutoMovieArchetypeBand.metres(2.75, 3, JUMP_PIT_RULES_SOURCE),
};

/** The band of each figure a rule measures, by event. */
export const JUMP_PIT_BANDS: Readonly<Record<AutoMovieArchetypeJumpPit.Kind, Bands>> = {
  longJump: {
    ...SHARED,
    gap: AutoMovieArchetypeBand.metres(1, 3, JUMP_PIT_RULES_SOURCE),
  },
  tripleJump: SHARED,
};
