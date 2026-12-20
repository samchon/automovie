import type { IAutoMovieSoftBodySurface } from "../soft";

/** Textile display state and its simulation clock. */
export interface IAutoMoviePerformanceCloth {
  readonly type: "cloth";
  readonly subject: string;
  readonly surface: IAutoMovieSoftBodySurface;
}
