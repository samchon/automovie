import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

/** One observation of compiler work, separate from authored events. */
export interface IAutoMovieCompilerExecution {
  readonly type: "execute" | "reuse" | "verify" | "evict" | "service";
  readonly name: string;
  readonly entry: string;

  /** Only placement-sensitive operations have an occurrence. */
  readonly occurrence?: IAutoMovieCompilerRegistry.IOccurrence;

  /**
   * Committed changes within this entry. An unchanged edit advances nothing.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly revision: number;
}
