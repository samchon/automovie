import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../IAutoMovieCompilerEdit";
import type { IReportSite } from "./IReportSite";
import type { ISourcePin } from "./ISourcePin";

/** A compiler-owned registry. Each host shares one database across entries. */
export interface IDatabase extends IAutoMovieCompilerRegistry {
  /**
   * Replace a forest or commit disjoint edits at once. Compare fields after
   * copying mutable data. Return false on an unchanged submission. Refusal
   * publishes nothing. OpenUSD ab07024aeea8 sdf/layer.cpp lines 2488–2508.
   */
  submit(
    entry: string,
    change: readonly IAutoMovieDeclaration[] | IAutoMovieCompilerEdit,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>, null>;

  /** Freeze the current source until the caller releases it. */
  pin(entry: string): ISourcePin;

  /**
   * Share sibling reads until the request exits. Resolve current source chains
   * and nested causes here, on both hits and misses, outside every tracked call.
   */
  request<Value, Kind extends string>(
    source: string | ISourcePin,
    use: IReportSite,
    operation: (context: IAutoMovieCompilerQueryContext) => IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<Kind>, null>,
  ): IAutoMovieResult<Value, IAutoMovieCompilerFinding<Kind | "stale">, null>;

  /** Release retained memos and pins. Published readers keep owned data. */
  close(): void;
}
