import type { IAutoMovieVector3 } from "@automovie/interface";

/** A force with its moment about one place. */
export interface IWrench {
  /** Newtons. */
  readonly force: IAutoMovieVector3;

  /** Newton metres. */
  readonly moment: IAutoMovieVector3;
}
