import type { AutoMovieArchetypeJellyfish } from "../../../../templates/animals/AutoMovieArchetypeJellyfish";

/** The sizes are estimates that an author can state over. */
export const JELLYFISH_REFERENCE: Readonly<
  Record<AutoMovieArchetypeJellyfish.Dimension, number>
> = {
  bellDiameter: 0.24,
  bellHeight: 0.1,
  bellWall: 0.012,
  tentacleLength: 0.3,
  mass: 0.5,
};
