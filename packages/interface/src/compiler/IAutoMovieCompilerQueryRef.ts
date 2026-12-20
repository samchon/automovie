import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";

/** Only the compiler registry issues references. Erased from emitted code. */
declare const signature: unique symbol;

/** Typed reference to a query installed by the compiler bundle. */
export interface IAutoMovieCompilerQueryRef<Key, Value, Kind extends string> {
  /** Stable name within the bundle. Only the registered implementation runs. */
  readonly name: string;

  /** Type witness preventing a name alone from selecting an arbitrary result. */
  readonly [signature]: (key: Key) => IAutoMovieCompilerResult<Value, Kind>;
}
