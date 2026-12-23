import type { IAutoMovieStagingAnswer } from "./IAutoMovieStagingAnswer";

/** The distance of two bodies over one interval. */
export interface IAutoMovieStagingReportPair {
  /** Id of one body. */
  readonly a: string;

  /** Id of the other body. The same id asks for the body against itself. */
  readonly b: string;

  /** What was found. An untested pair is never reported as clear. */
  readonly answer: IAutoMovieStagingAnswer;
}
