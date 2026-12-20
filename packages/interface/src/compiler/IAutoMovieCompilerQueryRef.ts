import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";

/** Typed reference to a query installed by the compiler bundle. */
export interface IAutoMovieCompilerQueryRef<Key, Value, Kind extends string> {
  /** Stable name within the bundle. Only the registered implementation runs. */
  readonly name: string;

  /** Type witness for read inference. References omit it at runtime. */
  readonly signature?: (key: Key) => IAutoMovieCompilerResult<Value, Kind>;
}
