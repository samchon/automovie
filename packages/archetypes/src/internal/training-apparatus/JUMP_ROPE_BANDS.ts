import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";
import { JUMP_ROPE_ROGUE } from "./JUMP_ROPE_ROGUE";

/**
 * The maker's ropes read.
 */
const JUMP_ROPE_ROGUE_SOURCE: string = "Rogue SR-1 bearing speed ropes: a coated 3/32 in cable of 120 in, or 10 and 11 ft, handles of 5.25 (SR-1S), 6.75 (SR-1) and 7.5 in (SR-1L), tapering to a 7/8 in grip (https://www.roguecanada.ca/rogue-bearing-speed-rope, https://www.roguefitness.com/ca/sr-1s-short-handle-bearing-speed-rope-color-series, https://www.rogueeurope.eu/rogue-sr-1-l-long-handle-speed-rope-eu?locale=en)";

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
