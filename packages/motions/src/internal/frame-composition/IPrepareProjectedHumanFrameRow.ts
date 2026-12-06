import type { AutoMovieHumanoidBone } from "@automovie/interface";

export interface IPrepareProjectedHumanFrameRow {
  readonly bone: AutoMovieHumanoidBone;
  readonly settled: boolean;
}
