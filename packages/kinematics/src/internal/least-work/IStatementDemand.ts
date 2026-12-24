import type { IAutoMovieResolvedPart } from "@automovie/interface";

import type { IMomentSpan } from "./IMomentSpan";

/** What one statement can change, and what it needs for that. */
export interface IStatementDemand {
  /** Roots and coordinates that it can give another value. */
  readonly writes: readonly IAutoMovieResolvedPart.IUnknown[];

  /** Roots and coordinates that it reads. */
  readonly reads: readonly IAutoMovieResolvedPart.IUnknown[];

  /** When it reads them, or `null` for one that has no moment. */
  readonly span: IMomentSpan | null;

  /** What it keeps from other moments. */
  readonly kept: readonly IStatementDemand.IKept[];

  /** Numbers of the statements that it reads by name. */
  readonly statements: readonly number[];

  /** Numbers of the bodies whose loose parts it reads. */
  readonly loose: readonly number[];

  /** Numbers of the bodies that are weighed for it, each with all that it carries. */
  readonly weighed: readonly number[];
}
export namespace IStatementDemand {
  /** What is kept from one moment. */
  export interface IKept {
    /** Number of the moment. */
    readonly moment: number;

    /** Roots and coordinates that are read there. */
    readonly reads: readonly IAutoMovieResolvedPart.IUnknown[];
  }
}
