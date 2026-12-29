import type { IAutoMovieError } from "@automovie/interface";

/** One finding on what a capture draws, as the operation returned it. */
export interface IEnvironmentCaptureFault {
  /** What the operation was asked for: a subject or one of its members. */
  readonly label: string;

  /** The finding with its severity, path and cause. */
  readonly finding: IAutoMovieError;
}
