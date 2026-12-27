import type { IAutoMovieVector3 } from "@automovie/interface";

/** Half a ball that rounds the end of a turned solid. */
export interface IHalfBall {
  /** Middle of its flat side, above the base of the section, metres. */
  readonly at: IAutoMovieVector3;

  /** Unit direction in which it stands out. */
  readonly toward: IAutoMovieVector3;

  /** Metres. */
  readonly radius: number;
}
