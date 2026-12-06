import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeJumpRope } from "../../gym/AutoMovieArchetypeJumpRope";

/** Each Rogue cable's length between the handles, metres. */
export const JUMP_ROPE_CABLES: Readonly<
  Record<AutoMovieArchetypeJumpRope.Cable, Readonly<{ length: number }>>
> = {
  "10ft": { length: 120 * AutoMovieArchetypeUnits.INCH },
  "11ft": { length: 11 * AutoMovieArchetypeUnits.FOOT },
};
