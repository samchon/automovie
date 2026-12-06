import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point read: its bone's index and the point in its frame, its origin when
 * absent.
 */
export interface ITarget {
  bone: number;
  point: IAutoMovieVector3 | undefined;
}
