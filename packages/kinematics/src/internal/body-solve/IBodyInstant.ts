import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** The reference of one performer read at one instant. */
export interface IBodyInstant {
  readonly time: number;
  readonly subject: Reader.ISubject;
}
