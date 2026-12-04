import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The sides of Side, as data.
 */
export const SIDES = [
  "left",
  "right",
] as const satisfies readonly NonNullable<AutoMovieHumanSide>[];
