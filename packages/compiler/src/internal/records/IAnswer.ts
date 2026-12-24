import type { IAutoMovieCompilerRegistry, IAutoMovieResult } from "@automovie/interface";

/** What a computation answers. A refusal is an answer like any other. */
export type IAnswer = IAutoMovieResult<unknown, IAutoMovieCompilerRegistry.IRelative<string>, null>;
