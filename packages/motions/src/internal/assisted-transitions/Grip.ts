import type { AutoMovieHumanoidRegion } from "@automovie/interface";

/**
 * The borne regions a bearer's left and right hands hold; null for a free
 * hand.
 */
export type Grip = readonly [
  AutoMovieHumanoidRegion | null,
  AutoMovieHumanoidRegion | null,
];
