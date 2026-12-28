import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
} from "@automovie/interface";

import type { IAnswer } from "./IAnswer";

/** One registered computation, with its types taken away. */
export interface IQuery {
  readonly name: string;

  /** The object that was registered. The same one may be registered again. */
  readonly definition: object;
  readonly opaque: boolean;
  readonly borrowable?: boolean;
  readonly frozen: boolean;
  readonly settled: boolean;
  readonly shareable: boolean;
  readonly installation?: string;
  readonly key?: (input: unknown) => unknown;
  readonly identity?: (input: unknown) => string;
  readonly equals?: (before: unknown, after: unknown) => boolean;
  readonly execute: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<unknown>,
    before?: unknown,
  ) => IAnswer;
}
