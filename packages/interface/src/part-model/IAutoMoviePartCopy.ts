import type { IAutoMoviePartDeclaredFrame } from "./IAutoMoviePartDeclaredFrame";

/**
 * One keyed occurrence of a repeated use.
 *
 * Its values take precedence over those of the use. Everything absent follows the use.
 */
export interface IAutoMoviePartCopy {
  /**
   * Identity among the copies of the use, by which `IAutoMoviePartRef.key` names it. The
   * place in the list names nothing, so copies may change their order.
   */
  readonly key: string;

  /**
   * Its frame relative to the use, for a copy that no join places. Absent, a join places
   * it. A copy with both is in conflict.
   */
  readonly frame?: IAutoMoviePartDeclaredFrame;

  /** Visual detail of this copy. */
  readonly detail?: "low" | "high";

  /** Seed of this copy in place of the stream that follows from its path. */
  readonly seed?: number;

  /** Named quantities of this copy in their declared units. */
  readonly values?: Readonly<Record<string, number>>;

  /** Explicit choice options of this copy, taking precedence over those of the use. */
  readonly choices?: Readonly<Record<string, string>>;
}
