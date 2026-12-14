import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IAxisSum } from "./IAxisSum";

/** One bone's summed layers, per axis. */
export interface IAxisAccumulator {
  bone: AutoMovieHumanoidBone;
  flexion: IAxisSum;
  abduction: IAxisSum;
  twist: IAxisSum;
}
