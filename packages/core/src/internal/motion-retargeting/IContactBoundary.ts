import type { AutoMovieHumanoidBone } from "@automovie/interface";

/** Open before an exact key (0) or close after it (1). */
export interface IContactBoundary {
  time: number;
  edge: 0 | 1;
  effector: AutoMovieHumanoidBone;
  slots: [number, number];
}
