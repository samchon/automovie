import type { IAutoMovieResolvedSpan } from "@automovie/interface";

/** Everything on which the answer of one span rests, as numbers of the staging. */
export interface ISpanProblem {
  /** The span. */
  readonly span: IAutoMovieResolvedSpan;

  /** Numbers of the statements that count in it, rising. */
  readonly statements: readonly number[];

  /** The bodies that are read, in the order in which the statements name them. */
  readonly bodies: readonly ISpanProblem.IBody[];

  /** Numbers of the roots and coordinates that are read, those that are open among them. */
  readonly read: ReadonlySet<number>;

  /** Whether the direction of the weight counts, so that only turns about it change nothing. */
  readonly upright: boolean;
}
export namespace ISpanProblem {
  /** What is read of one body. */
  export interface IBody {
    /** Number of the body. */
    readonly body: number;

    /** Whether its root is read. */
    readonly root: boolean;

    /** Numbers of the links between the root and all that is read, rising. */
    readonly links: readonly number[];

    /** Numbers of the coordinates that are read, rising. */
    readonly coordinates: readonly number[];

    /** Whether its root is open. */
    readonly free: boolean;

    /** Numbers of those of its coordinates that are open, rising. */
    readonly open: readonly number[];
  }
}
