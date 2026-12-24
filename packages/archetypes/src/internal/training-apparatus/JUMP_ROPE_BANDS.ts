import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_ROGUE } from "./JUMP_ROPE_ROGUE";
import { JUMP_ROPE_ROGUE_SOURCE } from "./JUMP_ROPE_ROGUE_SOURCE";

/** The band of each skipping rope dimension no cable or handle gives. */
export const JUMP_ROPE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeJumpRope.Dimension, IAutoMovieModelBand>>
> = {
  gripDiameter: AutoMovieArchetypeBand.metres(
    JUMP_ROPE_ROGUE.gripDiameter,
    JUMP_ROPE_ROGUE.gripDiameter,
    JUMP_ROPE_ROGUE_SOURCE,
  ),
};
