import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A target's place against the shoulder the trunk carries, world metres.
 */
export interface IHumanTrunkReachGap {
  /* The shoulder joint. */
  shoulder: IAutoMovieVector3;

  /* The point the arm reaches. */
  target: IAutoMovieVector3;

  /* The shoulder-to-target distance the arm may use, metres. */
  reach: number;
}
