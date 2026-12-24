import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

/** What a computation answers. A failure is an answer like any other, and it may bring a value. */
export type IAnswer = IAutoMovieResult<unknown, IAutoMovieCompilerRegistry.IRelative<string>>;
