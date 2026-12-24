import type { IAutoMovieVector3 } from "@automovie/interface";

/** What contacts have to give. */
export interface IMassLoad {
  /** Newtons in the world. */
  readonly force: IAutoMovieVector3;

  /** Newton metres about a place that whoever holds the load knows. */
  readonly moment: IAutoMovieVector3;
}
