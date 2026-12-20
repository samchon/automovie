import type { IAutoMovieCompilerFinding, IAutoMovieResult } from "../errors";
import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";

/** Injected into domain installers. It grants no access to sessions or edits. */
export interface IAutoMovieCompilerRegistry {
  /**
   * Return a tracked call bound to this definition. Reject name collisions
   * and foreign or expired contexts before executing any domain code.
   */
  register<Key, Value, Kind extends string>(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind>,
  ): (
    context: IAutoMovieCompilerQueryContext,
    key: Key,
  ) => IAutoMovieCompilerRegistry.IResult<Value, Kind>;
}

export namespace IAutoMovieCompilerRegistry {
  /**
   * Only a path relative to the evaluated node may enter a shared memo.
   * The outer request supplies the current use's rendered path, source chain,
   * iteration choices and film witness, including for nested causes.
   */
  export interface IRelative<Kind extends string> extends IAutoMovieCompilerFinding<Kind> {
    readonly path: "";
    readonly sources: readonly [];
    readonly iterations: readonly [];
    readonly causes?: readonly IRelative<string>[];
    readonly location?: never;
  }

  export type IResult<Value, Kind extends string> = IAutoMovieResult<Value, IRelative<Kind>, null>;

  /**
   * Backdate equal values separately from diagnostic provenance.
   * Salsa 72657530fc98 src/function/execute.rs lines 81–99 and
   * tests/accumulated_backdate.rs lines 39–83.
   */
  export interface IDefinition<Key, Value, Kind extends string> {
    readonly name: string;
    /** Placement keys include enclosing calls and each repeat ordinal. */
    readonly keying: "content" | "occurrence";
    /**
     * Report each retained owner and its full allocation size. Views report
     * their backing buffer separately. The database counts shared owners once
     * until eviction or release of the last memo retaining them.
     */
    readonly allocations: (value: Value, retain: (owner: object, bytes: number) => void) => void;
    /** Shared findings are relative. Attach current sources at each use. */
    readonly execute: (
      context: IAutoMovieCompilerQueryContext,
      key: Key,
    ) => IResult<Value, Kind>;
  }
}
