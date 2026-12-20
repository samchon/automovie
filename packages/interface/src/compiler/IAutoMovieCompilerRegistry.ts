import type { IAutoMovieCompilerQueryContext } from "./IAutoMovieCompilerQueryContext";
import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";

/** Injected into domain installers. It grants no access to sessions or edits. */
export interface IAutoMovieCompilerRegistry {
  /**
   * Return a tracked call bound to this definition. Reject name collisions
   * and foreign or expired contexts before executing any domain code.
   */
  register<Key, Value, Kind extends string>(
    definition: IAutoMovieCompilerRegistry.IDefinition<Key, Value, Kind>,
  ): (context: IAutoMovieCompilerQueryContext, key: Key) => IAutoMovieCompilerResult<Value, Kind>;
}

export namespace IAutoMovieCompilerRegistry {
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
    ) => IAutoMovieCompilerResult<Value, Kind>;
  }
}
