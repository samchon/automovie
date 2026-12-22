import type { IAutoMovieCompilerFinding } from "@automovie/interface";

/** Why one action, or a whole performer, is not played. */
export interface IRefusal {
  readonly performer: string;
  /** Null where no single action is at fault. */
  readonly action: string | null;
  /** The film second at which the action enters, which tells its repetitions apart. */
  readonly entry: number | null;
  readonly errors: readonly IAutoMovieCompilerFinding[];
}
