import { AutoMovieArchetypeUnits } from "../../../../primitives/physics/AutoMovieArchetypeUnits";

/** Each Rogue cable's length between the handles, metres. */
export const JUMP_ROPE_CABLES = {
  "10ft": { stock: 120 * AutoMovieArchetypeUnits.INCH },
  "11ft": { stock: 11 * AutoMovieArchetypeUnits.FOOT },
} satisfies Readonly<Record<string, Readonly<{ stock: number }>>>;
