import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeStartingBlock } from "../../sport/field/AutoMovieArchetypeStartingBlock";
import { STARTING_BLOCK_UNREAD_SOURCE } from "./STARTING_BLOCK_UNREAD_SOURCE";

/** The band of each starting block setting. */
export const STARTING_BLOCK_BANDS: Readonly<
  Record<AutoMovieArchetypeStartingBlock.Setting, IAutoMovieArchetypeBand>
> = {
  setback: AutoMovieArchetypeBand.metres(
    0.1,
    0.25,
    STARTING_BLOCK_UNREAD_SOURCE,
    true,
  ),
  spacing: AutoMovieArchetypeBand.metres(
    0.25,
    0.45,
    STARTING_BLOCK_UNREAD_SOURCE,
    true,
  ),
  angle: AutoMovieArchetypeBand.of(
    "degrees",
    25,
    50,
    STARTING_BLOCK_UNREAD_SOURCE,
    true,
  ),
};
