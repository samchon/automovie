import { IAutoMovieShot } from "@automovie/interface";

/*
 * A built shot with the index it was first supplied at.
 */
export interface IBuiltShot {
  /*
   * The first shot supplied under the id.
   */
  shot: IAutoMovieShot;

  /*
   * Its index in `shots`, for duplicate and duration reports.
   */
  index: number;
}
