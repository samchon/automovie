import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IAnswer } from "./IAnswer";

/** One registered computation, with its types taken away. */
export interface IQuery {
  readonly name: string;
  readonly keying: "content" | "occurrence";

  /** The object that was registered. The same one may be registered again. */
  readonly definition: object;
  readonly opaque: boolean;
  readonly identity?: (input: unknown) => string;
  readonly differs?: (
    before: unknown,
    after: unknown,
  ) => readonly IAutoMovieMotionInterval[];
  readonly within?: (
    answer: unknown,
    seconds: IAutoMovieMotionInterval,
  ) => unknown;
  readonly execute: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerRegistry.IKey<unknown>,
  ) => IAnswer;
}
