import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * One bone of a prepared rig with its own and its parent's index, -1 at a root.
 */
export interface IRateLink {
  bone: AutoMovieHumanoidBone;
  index: number;
  parent: number;
}
