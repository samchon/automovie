import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";
import type { IAutoMovieCompilerRegistry } from "./IAutoMovieCompilerRegistry";

/**
 * Where a part of the compiler registers what it computes, so that nothing is
 * computed twice and an edit computes only what it reaches.
 *
 * It stands on the registry of the session. A registered computation is called
 * like a function. Whether its answer was computed or kept never shows in the
 * answer.
 */
export interface IAutoMovieCompilerRecords {
  /**
   * Register one computation under a name that no other one has.
   *
   * The returned function must be called with the context of the running
   * request. What it reads through that context decides when its answer is
   * computed again. An equal new answer stops the effect of an edit.
   *
   * A failure is kept like a success, with the value that it may bring.
   */
  record<Input, Output, Kind extends string, Fallback = null>(
    definition: IAutoMovieCompilerRecords.IDefinition<Input, Output, Kind, Fallback>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
}
export namespace IAutoMovieCompilerRecords {
  /** One computation. */
  export interface IDefinition<
    Input,
    Output,
    Kind extends string,
    Fallback = null,
  > {
    /** Name of the service, unique in the session. */
    readonly name: string;

    /**
     * The identity of an input. Inputs with one identity are versions of one
     * thing, so an edit replaces the old answer and leaves none behind. Absent,
     * the content of the input is its identity.
     */
    readonly identity?: (input: Input) => string;

    /**
     * Compute the answer from the input and from what the context reads. It has
     * no other source and no effect.
     */
    readonly compute: (
      context: IAutoMovieCompilerQueryContext,
      input: Input,
    ) => IAutoMovieResult<Output, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;

    /**
     * Whether two runtime objects are one answer, which nobody else can tell. Absent, a
     * runtime object differs from every other. Plain answers are always compared as data.
     */
    readonly equals?: (before: Output, after: Output) => boolean;

    /**
     * Project the input of an invariant query (`edges.length === 0`) to a canonical
     * cache key, excluding pure optimization hints or substituting compact digests.
     * Queries that supply `key` must read no declarations (throws if any declaration
     * or non-invariant query is read during execution). Absent, the whole input is the key.
     */
    readonly key?: (input: Input) => unknown;

    /**
     * Freeze plain answers in place and return them directly to outermost callers
     * without cloning when the entire answer is deeply immutable (contains no
     * `Map`, `ArrayBuffer`, or `ArrayBufferView`). Answers holding mutable binary
     * views or maps are still cloned at the outermost boundary.
     */
    readonly frozen?: boolean;

    /**
     * Allow a pure invariant `opaque` answer (one that reads no declarations and
     * retains no session handle) to be shared across sessions through a caller-owned
     * `IAutoMovieCompilerSharedStore`. Ignored for non-invariant queries.
     */
    readonly shareable?: boolean;

    /** Keep a runtime object that is no plain data, as the registry defines it. */
    readonly opaque?: boolean;
  }
}
