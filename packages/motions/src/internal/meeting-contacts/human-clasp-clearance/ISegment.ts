import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A phalanx's bones by index, tip and radius.
 */
export interface ISegment {
  from: number;
  next: number | undefined;
  tip: IAutoMovieVector3;
  radius: number;
}
