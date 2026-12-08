import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/**
 * The part of a displayed quadruped its link frames are read from: its parts
 * and the record that holds its barrel.
 */
export type QuadrupedFramesModel = Pick<
  AutoMovieArchetype,
  "archetype" | "record" | "parts"
>;
