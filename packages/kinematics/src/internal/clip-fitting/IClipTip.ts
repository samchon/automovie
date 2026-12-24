import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a link leads, in the compared pose of both bodies. */
export interface IClipTip {
  /** In the world of the recording. */
  readonly source: IAutoMovieVector3;

  /** On the rig, in the frame of the map's place. */
  readonly target: IAutoMovieVector3;
}
