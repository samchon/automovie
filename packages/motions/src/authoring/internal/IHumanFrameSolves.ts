import type { AutoMovieHumanSide } from "@automovie/interface";

/*
 * The solves a frame target's places on the performer's own body need,
 * solved once by the command that reads the target and passed to each place:
 * per side a carry place names, its forearm-clearing abduction in degrees,
 * and per side a behind-head place names, its turn round the head in
 * radians.
 */
export interface IHumanFrameSolves {
  carry: Partial<Record<AutoMovieHumanSide, number>>;
  behindHead: Partial<Record<AutoMovieHumanSide, number>>;
}
