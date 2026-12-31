import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieCompilerContentKey } from "./IAutoMovieCompilerContentKey";
import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";

/** Injected into domain installers. It grants no access to sessions or edits. */
export interface IAutoMovieCompilerRegistry {
  /**
   * Return a tracked call bound to this definition.
   *
   * Reject name collisions and foreign or expired contexts before executing any domain code.
   */
  register<Key, Value, Kind extends string, Fallback = null>(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Fallback>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<Key>,
  ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
}

export namespace IAutoMovieCompilerRegistry {
  /**
   * Only a path relative to the evaluated node may enter a shared memo.
   *
   * The outer request supplies the current use's rendered path, source chain,
   * iteration choices and film witness, including for nested causes.
   */
  export interface IRelative<
    Kind extends string,
  > extends IAutoMovieCompilerFinding<Kind> {
    /** Resolve offending inputs from segments at publication. Cache measurements only. */
    readonly value: null | boolean | string | number | readonly number[];
    /**
     * Hops from the parent occurrence for each nested cause.
     *
     * Follow references in the request's own source map. A repeat ordinal
     * belongs to that hop, independently of its caller.
     */
    readonly via?: readonly IAutoMovieCompilerRegistry.IHop[];
    readonly path: "";
    readonly sources: readonly [];
    readonly iterations: readonly [];
    readonly causes?: readonly IAutoMovieCompilerRegistry.IRelative<string>[];
    readonly location?: never;
  }

  /** One path relative to a parent occurrence. */
  export interface IHop {
    /** Public steps from the parent occurrence. */
    readonly segments: readonly (string | number)[];
    /** Authored steps to follow for sources and values. Omit to follow the public steps. */
    readonly sourcePath?: readonly (string | number)[];
    /**
     * Local repeat ordinal, absent outside a repeat.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly iteration?: number;
  }

  /** Backdate equal values separately from diagnostic provenance. */
  export interface IDefinition<
    Key,
    Value,
    Kind extends string,
    Fallback = null,
  > {
    readonly name: string;
    /**
     * The identity of an input. Inputs with one identity are versions of one
     * thing, so an edit replaces the old answer. Absent, the content of the input is
     * its identity.
     */
    readonly identity?: (key: Key) => string;
    /**
     * Whether two `opaque` answers are one, which nobody else can tell. Absent, a
     * runtime object differs from every other. Plain answers are always compared as data.
     */
    readonly equals?: (before: Value, after: Value) => boolean;
    /**
     * Project the input of an invariant query (`edges.length === 0`) to a canonical
     * cache key, excluding pure optimization hints or substituting compact digests.
     * Queries that supply `key` must read no declarations (throws if any declaration
     * or non-invariant query is read during execution). Absent, the whole input is the key.
     */
    readonly key?: (key: Key) => unknown;
    /**
     * Freeze plain answers in place and return them to outermost callers without
     * cloning. A `Map`, `ArrayBuffer` or `ArrayBufferView` in an answer stays mutable,
     * so it is copied for each such caller together with the objects that lead to it.
     * Every other part is shared and frozen.
     */
    readonly frozen?: boolean;
    /**
     * Whether each answer stands as it was built. The query then promises that nobody writes into
     * an answer or its findings after it answered, and that a field computed at its first read gives
     * the same value at every later one, so the session keeps the answer itself. A hidden field stays
     * on it, uncounted. Absent, each record and list that is not frozen is copied once with the values
     * that it has then.
     */
    readonly settled?: boolean;
    /**
     * Allow a pure invariant `opaque` answer (one that reads no declarations and
     * retains no session handle) to be shared across sessions through a caller-owned
     * `IAutoMovieCompilerSharedStore`. Ignored for non-invariant queries.
     */
    readonly shareable?: boolean;
    /**
     * Whether an opaque answer can be reused in the same session when all
     * recorded dependencies remain equal. The answer must retain no request
     * or view handle. This promise does not extend to another session.
     * Absent, an opaque answer with declaration reads belongs to its view.
     */
    readonly borrowable?: boolean;
    /**
     * Retain compiled in-memory runtime objects (e.g. closures or prepared track tables)
     * inside the session database without structural encoding, cloning, or disk archiving.
     * Dependency tracking, incremental verification, trimming and session close remain active.
     */
    readonly opaque?: boolean;
    /**
     * Attach current sources at each use.
     *
     * Reject retained request handles transitively, including in successful values and diagnostic payloads.
     *
     * `before` is a value that another version of the same identity was answered with, absent when none is
     * held. It may spare work only: without it the answer has to be the same.
     */
    readonly execute: (
      context: IAutoMovieCompilerQueryContext,
      key: IAutoMovieCompilerContentKey<Key>,
      before?: Value | Fallback,
    ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, Fallback>;
  }
}
