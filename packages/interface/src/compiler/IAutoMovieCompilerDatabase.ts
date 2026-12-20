import type { AutoMovieCompilerFindingKind } from "./AutoMovieCompilerFindingKind";
import type { AutoMovieCompilerKey } from "./AutoMovieCompilerKey";
import type { IAutoMovieCompilerQuery } from "./IAutoMovieCompilerQuery";
import type { IAutoMovieCompilerQueryRef } from "./IAutoMovieCompilerQueryRef";
import type { IAutoMovieCompilerRead } from "./IAutoMovieCompilerRead";
import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";
import type { IAutoMovieCompilerSnapshot } from "./IAutoMovieCompilerSnapshot";

/**
 * Compiler-owned registry and submission boundary for one host.
 *
 * Registration follows Salsa 72657530fc98, src/zalsa.rs lines 495–534.
 * Stable names survive module reloads under an identical compiler digest.
 */
export interface IAutoMovieCompilerDatabase<Module, Inputs extends object> {
  /** Digest of the installed compiler bundle. */
  readonly digest: AutoMovieCompilerKey;

  /** Ignore duplicate registration under this digest. A different digest throws. */
  register<Key, Value, Kind extends string>(
    digest: AutoMovieCompilerKey,
    query: IAutoMovieCompilerQuery<Key, Value, Kind, Inputs>,
  ): IAutoMovieCompilerQueryRef<Key, Value, Kind>;

  /** Snapshot mutable data, compare fields and commit all changes atomically. */
  submit(entry: string, module: Module): IAutoMovieCompilerResult<IAutoMovieCompilerSnapshot, AutoMovieCompilerFindingKind>;

  /** Share sibling reads, then release request-local values on every exit. */
  request<Value, Kind extends string>(
    snapshot: IAutoMovieCompilerSnapshot,
    operation: (view: IAutoMovieCompilerRead) => IAutoMovieCompilerResult<Value, Kind>,
  ): IAutoMovieCompilerResult<Value, Kind | "stale">;

  /** Release retained entries when the host closes. */
  close(): void;
}
