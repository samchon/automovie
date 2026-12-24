import type { IAutoMovieVector3 } from "@automovie/interface";

/** A force and a moment about a point that both sides know, in the world. */
export interface IWrench {
  /** Newtons. */
  readonly force: IAutoMovieVector3;

  /** Newton metres. */
  readonly moment: IAutoMovieVector3;
}
