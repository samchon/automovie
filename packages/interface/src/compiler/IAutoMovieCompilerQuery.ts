import type { IAutoMovieCompilerContext } from "./IAutoMovieCompilerContext";
import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";

/** One compiler-installed unit of reuse. Its answer contains only data. */
export interface IAutoMovieCompilerQuery<Key, Value, Kind extends string, Inputs extends object = object> {
  /** Stable name within a compiler bundle. */
  readonly name: string;

  /** Placement and event keys include the occurrence path and repeat ordinals. */
  readonly keying: "content" | "occurrence";

  /** Value bytes. The database counts each retained allocation only once. */
  readonly byteLength: (value: Value) => number;

  /** Execute against a read-only request. Recursive query execution throws. */
  readonly execute: (context: IAutoMovieCompilerContext<Inputs>, key: Key) => IAutoMovieCompilerResult<Value, Kind>;
}
