import type { IAutoMovieMotionInterval } from "../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieCompilerContentKey } from "./IAutoMovieCompilerContentKey";
import type { IAutoMovieCompilerOccurrenceKey } from "./IAutoMovieCompilerOccurrenceKey";
import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieCompilerOwner } from "./IAutoMovieCompilerOwner";
import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";

/** Injected into domain installers. It grants no access to sessions or edits. */
export interface IAutoMovieCompilerRegistry {
  /**
   * Return a tracked call bound to this definition.
   *
   * Reject name collisions and foreign or expired contexts before executing any domain code.
   * A call that names `seconds` reads only this part of the answer, given by `within`.
   */
  register<Key, Value, Kind extends string, Mode extends "content" | "occurrence">(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Mode>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
    seconds?: IAutoMovieMotionInterval,
  ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>;
}

export namespace IAutoMovieCompilerRegistry {
  /**
   * Content requests never carry a call site.
   *
   * Occurrence requests retain the full lexical and repeat identity. Reject a mismatch with the
   * registered definition before invoking the service.
   */
  export type IKey<Key> = IAutoMovieCompilerContentKey<Key> | IAutoMovieCompilerOccurrenceKey<Key>;

  export interface IOccurrence {
    readonly owners: readonly IAutoMovieCompilerOwner[];
    readonly calls: readonly string[];
    readonly iterations: readonly number[];
  }

  /**
   * Only a path relative to the evaluated node may enter a shared memo.
   *
   * The outer request supplies the current use's rendered path, source chain,
   * iteration choices and film witness, including for nested causes.
   */
  export interface IRelative<Kind extends string> extends IAutoMovieCompilerFinding<Kind> {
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
    readonly segments: readonly (string | number)[];
    /**
     * Local repeat ordinal, absent outside a repeat.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly iteration?: number;
  }

  /**
   * Backdate equal values separately from diagnostic provenance.
   *
   * Salsa 72657530fc98 src/function/execute.rs lines 81–99 and
   * tests/accumulated_backdate.rs lines 39–83.
   */
  export interface IDefinition<Key, Value, Kind extends string, Mode extends "content" | "occurrence"> {
    readonly name: string;
    /** Placement keys include enclosing calls and each repeat ordinal. */
    readonly keying: Mode;
    /**
     * The identity of an input. Inputs with one identity are versions of one
     * thing, so an edit replaces the old answer. Absent, the content of the input is
     * its identity.
     */
    readonly identity?: (key: Key) => string;
    /**
     * The seconds in which two answers over time differ. Absent, any difference
     * reaches every reader.
     */
    readonly differs?: (before: Value, after: Value) => readonly IAutoMovieMotionInterval[];
    /**
     * The part of an answer that a reader of these seconds may see. It needs
     * `differs`, because a reader is left alone only by a change that it could not
     * have seen.
     */
    readonly within?: (answer: Value, seconds: IAutoMovieMotionInterval) => Value;
    /**
     * Retain compiled in-memory runtime objects (e.g. closures or prepared track tables)
     * inside the session database without structural encoding, cloning, or disk archiving.
     * Dependency tracking, incremental verification, LRU eviction and session close remain active.
     */
    readonly opaque?: boolean;
    /**
     * Attach current sources at each use.
     *
     * Reject retained request handles transitively, including in successful values and diagnostic payloads.
     */
    readonly execute: (
      context: IAutoMovieCompilerQueryContext,
      key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
    ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>;
  }
}
