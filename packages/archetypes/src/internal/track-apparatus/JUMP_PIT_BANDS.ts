import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeJumpPit } from "../../models/sport/field/AutoMovieArchetypeJumpPit";
import { JUMP_PIT_RULES_SOURCE } from "./JUMP_PIT_RULES_SOURCE";
import { JUMP_PIT_SHARED } from "./JUMP_PIT_SHARED";

/** The band of each figure a rule measures, by event. */
export const JUMP_PIT_BANDS: Readonly<
  Record<
    Exclude<AutoMovieArchetypeJumpPit.Kind, "specimen">,
    Readonly<Partial<Record<AutoMovieArchetypeJumpPit.Dimension, IAutoMovieModelBand>>>
  >
> = {
  longJump: {
    ...JUMP_PIT_SHARED,
    gap: AutoMovieArchetypeBand.metres(1, 3, JUMP_PIT_RULES_SOURCE),
  },
  tripleJump: JUMP_PIT_SHARED,
};
