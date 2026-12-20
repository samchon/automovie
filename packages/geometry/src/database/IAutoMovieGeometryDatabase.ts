import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerResult,
  IAutoMovieDeclaration,
  IAutoMovieEdit,
} from "@automovie/interface";

import type { IAutoMovieGeometryQuery } from "./IAutoMovieGeometryQuery";
import type { IAutoMovieGeometryQueryContext } from "./IAutoMovieGeometryQueryContext";

/** A compiler-owned registry. Each host shares one database across entries. */
export interface IAutoMovieGeometryDatabase {
  /** SHA-256 digest of the compiler bundle used for archive compatibility. */
  readonly digest: string;

  /**
   * Bind a definition once. A different definition under the same name is
   * a programming error. Reject a foreign or expired context before dispatch.
   */
  register<Key, Value, Kind extends string>(
    definition: IAutoMovieGeometryQuery<Key, Value, Kind>,
  ): (context: IAutoMovieGeometryQueryContext, key: Key) => IAutoMovieCompilerResult<Value, Kind>;

  /**
   * Replace a forest or commit disjoint edits at once. Compare fields after
   * copying mutable data. Return false on an unchanged submission. Refusal
   * publishes nothing. OpenUSD ab07024aeea8 sdf/layer.cpp lines 2488–2508.
   */
  submit(
    entry: string,
    change: readonly IAutoMovieDeclaration[] | IAutoMovieEdit,
  ): IAutoMovieCompilerResult<boolean, AutoMovieCompilerFindingKind>;

  /** Freeze the current source until the caller releases it. */
  pin(entry: string): IAutoMovieGeometryDatabase.IPin;

  /** Share sibling reads until the request exits. Live entries bind at entry. */
  request<Value, Kind extends string>(
    source: string | IAutoMovieGeometryDatabase.IPin,
    operation: (context: IAutoMovieGeometryQueryContext) => IAutoMovieCompilerResult<Value, Kind>,
  ): IAutoMovieCompilerResult<Value, Kind | "stale">;

  /** Release retained memos and pins. Published readers keep owned data. */
  close(): void;
}

export namespace IAutoMovieGeometryDatabase {
  /** Validate handle identity against the issuing database on every request. */
  export interface IPin {
    readonly entry: string;
    release(): void;
  }
}
