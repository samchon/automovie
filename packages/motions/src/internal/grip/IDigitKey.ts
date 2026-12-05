import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/** The digits' clinical angles at one key of a preshape. */
export interface IDigitKey {
  time: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
