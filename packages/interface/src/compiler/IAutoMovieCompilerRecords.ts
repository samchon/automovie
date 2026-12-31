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
     *
     * `before` is a value that another version of the same identity was answered with, absent when none is
     * held. It may spare work only: without it the answer has to be the same.
     */
    readonly compute: (
      context: IAutoMovieCompilerQueryContext,
      input: Input,
      before?: Output | Fallback,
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
     * Freeze plain answers in place and return them to outermost callers without
     * cloning. A `Map`, `ArrayBuffer` or `ArrayBufferView` in an answer stays mutable,
     * so it is copied for each such caller together with the objects that lead to it.
     * Every other part is shared and frozen.
     */
    readonly frozen?: boolean;

    /**
     * Whether each answer stands as it was built, as the registry defines it. The computation
     * then promises that nobody writes into an answer or its findings after it answered, and the
     * session keeps the answer itself instead of a copy.
     */
    readonly settled?: boolean;

    /**
     * Allow a pure invariant `opaque` answer (one that reads no declarations and
     * retains no session handle) to be shared across sessions through a caller-owned
     * `IAutoMovieCompilerSharedStore`. Ignored for non-invariant queries.
     */
    readonly shareable?: boolean;
    /**
     * Permit reuse of an opaque answer within one session when every recorded
     * dependency remains equal. The answer must retain no request or view
     * handle. Absent, declaration-dependent answers stay with their view.
     */
    readonly borrowable?: boolean;

    /** Keep a runtime object that is no plain data, as the registry defines it. */
    readonly opaque?: boolean;
  }
}
