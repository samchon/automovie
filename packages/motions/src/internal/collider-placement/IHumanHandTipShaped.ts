import type { AutoMovieHumanoidBone } from "@automovie/interface";

/**
 * A shape's joint, clinical degrees, and whether a curl flexes it.
 */
export interface IHumanHandTipShaped {
  bone: AutoMovieHumanoidBone;
  flexion: number;
  abduction: number;
  twist: number;
  curls: boolean;
}
