import type { IAutoMovieCompilerQueryRef } from "./IAutoMovieCompilerQueryRef";
import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";

/** Access to registered queries at a single committed revision. */
export interface IAutoMovieCompilerRead {
  /** Fetch the typed answer, including findings for this occurrence. */
  read<Key, Value, Kind extends string>(
    query: IAutoMovieCompilerQueryRef<Key, Value, Kind>,
    key: Key,
  ): IAutoMovieCompilerResult<Value, Kind>;
}
