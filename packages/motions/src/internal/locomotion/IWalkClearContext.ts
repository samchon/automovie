import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Companion check of walkClear.
 */
export interface IWalkClearContext {
  to: IAutoMovieVector3;
  via?: IAutoMovieVector3[];
}
