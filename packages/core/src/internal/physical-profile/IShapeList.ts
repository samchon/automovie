import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/*
 * One of a segment's collider lists with the key its defects are reported
 * under.
 */
export interface IShapeList {
  /*
   * The list's field name in the segment.
   */
  key: string;

  /*
   * The list's colliders.
   */
  shapes: readonly IAutoMoviePhysicalShape[];
}
