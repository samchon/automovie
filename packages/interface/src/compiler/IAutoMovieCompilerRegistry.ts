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
   */
  register<Key, Value, Kind extends string, Mode extends "content" | "occurrence">(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind, Mode>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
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
     *
     * @todo The session has to replace the old answer by it. Until then every
     *   version is kept like an input of its own, which costs room and no answer.
     */
    readonly identity?: (key: Key) => string;
    /**
     * The seconds in which two answers over time differ. Absent, any difference
     * reaches every reader.
     *
     * @todo The session has to leave readers of other seconds alone by it. Until
     *   then they are computed again, which costs time and no answer.
     */
    readonly differs?: (before: Value, after: Value) => readonly IAutoMovieMotionInterval[];
    /**
     * Retain compiled in-memory runtime objects (e.g. closures or prepared track tables)
     * inside the session database without structural encoding, cloning, or disk archiving.
     * Dependency tracking, incremental verification, LRU eviction and session close remain active.
     */
    readonly opaque?: boolean;
    /**
     * Report additional storage retained outside the returned data.
     *
     * The database counts ordinary data and the entire backing allocation of
     * each view automatically. Report any other owner at its full byte size.
     * Shared owners count once until the last retaining memo is released.
     */
    readonly allocations?: (value: Value, retain: (owner: object, bytes: number) => void) => void;
    /**
     * Opt-in fixed-point cycle recovery following Salsa 72657530fc98
     * `src/cycle.rs` and `src/function/execute.rs` (Apache-2.0/MIT).
     * When omitted, cycles throw immediately.
     */
    readonly cycle?: IAutoMovieCompilerRegistry.ICycle<Key, Value, Kind, Mode>;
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

  /** Opt-in fixpoint cycle recovery configuration for one query definition. */
  export interface ICycle<Key, Value, Kind extends string, Mode extends "content" | "occurrence"> {
    /** Provisional initial value returned when a recursive cycle reaches this head. */
    readonly initial: (
      key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
    ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>;
    /** Optional candidate refinement across fixpoint iterations. */
    readonly refine?: (
      previous: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>,
      candidate: IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>,
      iteration: number,
      key: Extract<IAutoMovieCompilerRegistry.IKey<Key>, Record<"type", Mode>>,
    ) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>;
    /**
     * Maximum fixpoint iterations before refusing with `termination: "exhausted"` (default 200).
     *
     * @todo Waits for the compiler to refuse a cycle without this value by its
     *   name; then this field is required and its default goes.
     */
    readonly maxIterations?: number;
  }
}
