import type { AutoMovieCompiler } from "../../AutoMovieCompiler";

/** Work that is running or waits for its turn, and which requests may join it. */
export interface IPendingJob {
  readonly work: ReturnType<AutoMovieCompiler["runJob"]>;
  readonly limit: number;
  readonly replace: boolean;
}
