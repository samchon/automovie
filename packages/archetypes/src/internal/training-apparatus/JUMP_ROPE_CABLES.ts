import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";

/** Each Rogue cable's length between the handles, metres. */
export const JUMP_ROPE_CABLES: Readonly<
  Record<AutoMovieArchetypeJumpRope.Cable, Readonly<{ stock: number }>>
> = {
  "10ft": { stock: 120 * AutoMovieArchetypeUnits.INCH },
  "11ft": { stock: 11 * AutoMovieArchetypeUnits.FOOT },
};
