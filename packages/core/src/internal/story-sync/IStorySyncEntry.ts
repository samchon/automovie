import { IAutoMovieStorySyncPoint } from "@automovie/interface";

/**
 * One addressed event's measurement, with why it has no story time.
 */
export interface IStorySyncEntry {
  /**
   * The event as reported in the outcome.
   */
  point: IAutoMovieStorySyncPoint;

  /**
   * Why the event has no story time, or null when it has one.
   */
  reason: string | null;
}
