import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/** Each Rogue handle's length, metres. */
export const JUMP_ROPE_HANDLES = {
  "SR-1": { handleLength: 6.75 * AutoMovieArchetypeUnits.INCH },
  "SR-1S": { handleLength: 5.25 * AutoMovieArchetypeUnits.INCH },
  "SR-1L": { handleLength: 7.5 * AutoMovieArchetypeUnits.INCH },
} satisfies Readonly<Record<string, Readonly<{ handleLength: number }>>>;
