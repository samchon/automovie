import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** One bone a gait drives: each axis by cycle time, null where none drives it. */
export interface IGaitJoint {
  bone: AutoMovieHumanoidBone;
  flexion: (t: number) => number | null;
  abduction: (t: number) => number | null;
  twist: (t: number) => number | null;
}
