import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One joint between two keys: each axis by the segment's parameter. */
export interface ILerpJoint {
  bone: AutoMovieHumanoidBone;
  flexion: (u: number) => number | null;
  abduction: (u: number) => number | null;
  twist: (u: number) => number | null;
}
