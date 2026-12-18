import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeJumpRope } from "../../models/gym/AutoMovieArchetypeJumpRope";

/** Each Rogue handle's length, metres. */
export const JUMP_ROPE_HANDLES: Readonly<
  Record<AutoMovieArchetypeJumpRope.Handle, Readonly<{ handleLength: number }>>
> = {
  "SR-1": { handleLength: 6.75 * AutoMovieArchetypeUnits.INCH },
  "SR-1S": { handleLength: 5.25 * AutoMovieArchetypeUnits.INCH },
  "SR-1L": { handleLength: 7.5 * AutoMovieArchetypeUnits.INCH },
};
