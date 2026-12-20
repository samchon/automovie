import type { AutoMovieCompilerFindingKind } from "./AutoMovieCompilerFindingKind";
import type { IAutoMovieCompilerQuery } from "./IAutoMovieCompilerQuery";
import type { IAutoMovieCompilerContext } from "./IAutoMovieCompilerContext";
import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";
import type { IAutoMovieCompilerSnapshot } from "./IAutoMovieCompilerSnapshot";

/**
 * Compiler-owned registry and submission boundary for one host.
 *
 * Registration follows Salsa 72657530fc98, src/zalsa.rs lines 495–534.
 * Stable names survive module reloads under an identical compiler digest.
 */
export interface IAutoMovieCompilerDatabase<Module, Inputs extends object> {
  /** SHA-256 digest of the installed compiler bundle. */
  readonly digest: string;

  /**
   * Install once and return the tracked call for this exact definition.
   * A distinct definition under the same name is a compiler error. Reject a
   * foreign database or expired context before entering the query. Rebind
   * shared findings to the current use, including locations and iterations.
   */
  register<Key, Value, Kind extends string>(
    query: IAutoMovieCompilerQuery<Key, Value, Kind, Inputs>,
  ): (context: IAutoMovieCompilerContext<Inputs>, key: Key) => IAutoMovieCompilerResult<Value, Kind>;

  /** Snapshot mutable data, compare fields and commit all changes atomically. */
  submit(entry: string, module: Module): IAutoMovieCompilerResult<IAutoMovieCompilerSnapshot, AutoMovieCompilerFindingKind>;

  /** Share sibling reads, then release request-local values on every exit. */
  request<Value, Kind extends string>(
    snapshot: IAutoMovieCompilerSnapshot,
    operation: (context: IAutoMovieCompilerContext<Inputs>) => IAutoMovieCompilerResult<Value, Kind>,
  ): IAutoMovieCompilerResult<Value, Kind | "stale">;

  /** Release retained entries when the host closes. */
  close(): void;
}
