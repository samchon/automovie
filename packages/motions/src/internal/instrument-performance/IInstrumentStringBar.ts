import type { IAutoMovieVector3 } from "@automovie/interface";

/** A rigid bar's ends and unit axis in world metres. */
export interface IInstrumentStringBar {
  start: IAutoMovieVector3;
  end: IAutoMovieVector3;
  axis: IAutoMovieVector3;
}
