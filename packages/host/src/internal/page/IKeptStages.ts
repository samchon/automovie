import type { IAutoMovieCompilerJobRequest } from "@automovie/compiler";

/** Where a preparation keeps the results of its stages, and the stages it keeps. */
export interface IKeptStages {
  readonly folder: string;

  /** The digest of each stage's own program text, by the name of the stage. */
  readonly programs: Readonly<Record<string, string>>;

  /** Hears the size of each entry that is written. */
  readonly wrote?: (bytes: number) => void;

  /** The entry opens its trial after receiving the stage keeper. */
  readonly trial?: () => IAutoMovieCompilerJobRequest.ITrial | undefined;
}
