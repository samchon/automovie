import type { IAutoMovieResolvedPart } from "./IAutoMovieResolvedPart";

/**
 * What is solved together, what follows without a solve, and what comes first.
 *
 * Every active statement stands in exactly one of `parts`, `carried` and
 * `given`.
 */
export interface IAutoMovieResolvedOrder {
  /** The parts. Each stands behind the parts whose results it takes. */
  readonly parts: readonly IAutoMovieResolvedPart[];

  /**
   * Bodies whose place is that of their holder times a fixed transform, a holder
   * before what it holds. They need no solve.
   */
  readonly carried: readonly IAutoMovieResolvedOrder.ICarried[];

  /** Bodies whose place several relations give together. */
  readonly shared: readonly IAutoMovieResolvedOrder.IShared[];

  /** Numbers of the statements that nothing open can change. They are only read. */
  readonly given: Int32Array;

  /**
   * Numbers of the bodies whose common mass one movement carries, one list for
   * each group. A body whose root is decided otherwise is in none.
   */
  readonly masses: readonly Int32Array[];
}
export namespace IAutoMovieResolvedOrder {
  /** A body that one relation places whole. */
  export interface ICarried {
    /** Number of the body. */
    readonly body: number;

    /** Number of the relation. */
    readonly statement: number;
  }

  /** A body that several relations place. */
  export interface IShared {
    /** Number of the body. */
    readonly body: number;

    /** Numbers of the relations. */
    readonly statements: Int32Array;
  }
}
