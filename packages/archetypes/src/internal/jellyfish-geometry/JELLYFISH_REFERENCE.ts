import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";

/** An authored layout; no specimen was measured, and every value is a choice that its author may replace. */
export const JELLYFISH_REFERENCE: Readonly<
  Record<AutoMovieArchetypeJellyfish.Dimension, number>
> = {
  bellDiameter: 0.24,
  bellHeight: 0.1,
  bellWall: 0.012,
  tentacleLength: 0.3,
  mass: 0.5,
};
