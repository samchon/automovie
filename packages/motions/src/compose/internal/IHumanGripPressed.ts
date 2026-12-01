import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * Phalanges a clearance lets sink deeper than the rest: their bones and how
 * much deeper, metres.
 */
export interface IHumanGripPressed {
  bones: ReadonlySet<AutoMovieHumanoidBone>;
  by: number;
}
