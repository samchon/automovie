import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Skin of one person's neck, in millimetres, from the shoulders up into the head. The
 * head and the trunk both follow it where they meet. Places count from the neck's joint
 * with the trunk, 0, to the middle of the neck, 1.
 */
export interface IHumanNeck {
  /** Skin at a place from the notch of the breastbone on, in a direction in degrees from the left side towards the front. */
  at(place: number, direction: number): AutoMovieVector3Tuple;
}
