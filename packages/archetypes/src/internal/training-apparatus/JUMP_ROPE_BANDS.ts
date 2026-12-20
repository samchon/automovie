import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_ROGUE_SOURCE } from "./JUMP_ROPE_ROGUE_SOURCE";

/** The band of each skipping rope dimension no cable or handle gives. */
export const JUMP_ROPE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeJumpRope.Dimension, IAutoMovieModelBand>>
> = {
  gripDiameter: AutoMovieArchetypeBand.metres(
    0.875 * AutoMovieArchetypeUnits.INCH,
    0.875 * AutoMovieArchetypeUnits.INCH,
    JUMP_ROPE_ROGUE_SOURCE,
  ),
};
