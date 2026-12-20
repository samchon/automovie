import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieCompilerEdit } from "../../session";
import type { IForest } from "../inputs";
import type { IStore } from "../memo";
import type { IBinding } from "./IBinding";
import type { IMemory } from "./IMemory";
import type { ISourcePin } from "./ISourcePin";

/** A compiler-owned registry. Each host shares one database across entries. */
export interface IDatabase extends IAutoMovieCompilerRegistry {
  readonly store: IStore;
  readonly signal: AbortSignal;
  memory(): IMemory;
  snapshot(entry: string): IForest | undefined;
  /**
   * Replace a forest or commit disjoint edits at once.
   *
   * Compare fields after copying mutable data. Return false on an unchanged submission. Refusal
   * publishes nothing. OpenUSD ab07024aeea8 sdf/layer.cpp lines 2488–2508.
   */
  submit(
    entry: string,
    change: readonly IAutoMovieDeclaration[] | IAutoMovieCompilerEdit,
  ): IAutoMovieResult<boolean, IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind | "stale">, null>;

  /** Freeze the current source until the caller releases it. */
  pin(entry: string): ISourcePin;

  /**
   * Share sibling reads until the request exits.
   *
   * Resolve current source chains and nested causes here, on both hits and misses, outside every tracked call.
   */
  bind(
    source: string | ISourcePin,
    locals: readonly IAutoMovieDeclaration[],
  ): IBinding;

  /** Release retained memos and pins. Published readers keep owned data. */
  close(): void;
}
