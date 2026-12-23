import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { JUMP_PIT_RULES_SOURCE } from "./JUMP_PIT_RULES_SOURCE";

/** The bands both events share. */
export const JUMP_PIT_SHARED: Readonly<
  Record<"boardLength" | "boardWidth" | "width", IAutoMovieModelBand>
> = {
  boardLength: AutoMovieArchetypeBand.metres(1.21, 1.23, JUMP_PIT_RULES_SOURCE),
  boardWidth: AutoMovieArchetypeBand.metres(0.198, 0.202, JUMP_PIT_RULES_SOURCE),
  width: AutoMovieArchetypeBand.metres(2.75, 3, JUMP_PIT_RULES_SOURCE),
};
