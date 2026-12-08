import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * A digit of the flat hand and the finger the held angles give it, if any.
 */
export interface IDigit {
  bone: AutoMovieHumanoidBone;
  fixed: readonly [number, number, number] | undefined;
  to: readonly [number, number, number];
}
