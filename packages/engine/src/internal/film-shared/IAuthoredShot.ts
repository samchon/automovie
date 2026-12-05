import { IAutoMovieShot } from "@automovie/interface";

/** A shot and its position in the authored sequence. */
export interface IAuthoredShot {
  /**
   * The first shot supplied under the id.
   */
  shot: IAutoMovieShot;

  /**
   * Its index in `shots`, for duplicate and duration reports.
   */
  index: number;
}
