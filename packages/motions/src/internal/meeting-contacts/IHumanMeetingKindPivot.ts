import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A contact's pivot and its reach about it.
 */
export interface IHumanMeetingKindPivot {
  /**
   * The pivot, world metres: the acting shoulder, or the hips for a site.
   */
  point: IAutoMovieVector3;

  /**
   * The contact's distance from the pivot at full reach, metres.
   */
  radius: number;
}
