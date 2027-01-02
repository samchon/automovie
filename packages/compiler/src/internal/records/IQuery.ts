import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
} from "@automovie/interface";

import type { IAnswer } from "./IAnswer";
import type { TRACE_PROJECTION } from "./TRACE_PROJECTION";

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
  /** Session-unique occurrence owning alternate allocations across edits. */
  historyOwner?: (input: unknown) => string;
  readonly installation?: string;
  readonly key?: (input: unknown) => unknown;
  readonly identity?: ((input: unknown) => string) & {
    readonly [TRACE_PROJECTION]?: { readonly reader: string; readonly source: string };
  };
  readonly equals?: (before: unknown, after: unknown) => boolean;
  readonly execute: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<unknown>,
    before?: unknown,
  ) => IAnswer;
}
