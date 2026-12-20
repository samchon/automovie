import type { IAutoMovieCompilerResult } from "@automovie/interface";

import type { IAutoMovieGeometryQueryContext } from "./IAutoMovieGeometryQueryContext";

/**
 * One compiler computation. Backdate equal values separately from diagnostic
 * provenance. Salsa 72657530fc98 src/function/execute.rs lines 81–99 and
 * tests/accumulated_backdate.rs lines 39–83.
 */
export interface IAutoMovieGeometryQuery<Key, Value, Kind extends string> {
  readonly name: string;
  /** Placement keys include enclosing calls and each repeat ordinal. */
  readonly keying: "content" | "occurrence";
  /** Retained value bytes. Account for shared allocations only once. */
  readonly byteLength: (value: Value) => number;
  /** A content query reports relative findings. Attach sources at the use. */
  readonly execute: (
    context: IAutoMovieGeometryQueryContext,
    key: Key,
  ) => IAutoMovieCompilerResult<Value, Kind>;
}
