import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { JUMP_ROPE_CABLES } from "./JUMP_ROPE_CABLES";
import { JUMP_ROPE_ROGUE_SOURCE } from "./JUMP_ROPE_ROGUE_SOURCE";

/** The staged loop's width and reach, which the longest cable bounds. */
export const JUMP_ROPE_SWING_BANDS = {
  separation: AutoMovieArchetypeBand.metres(
    0,
    JUMP_ROPE_CABLES["11ft"].length,
    JUMP_ROPE_ROGUE_SOURCE,
  ),
  reach: AutoMovieArchetypeBand.metres(
    0,
    JUMP_ROPE_CABLES["11ft"].length / 2,
    JUMP_ROPE_ROGUE_SOURCE,
  ),
} as const;
