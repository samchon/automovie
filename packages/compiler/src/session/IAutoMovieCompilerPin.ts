import type { AutoMovieCompiler } from "../AutoMovieCompiler";

/**
 * Hold one source snapshot across a group of reads.
 *
 * Release after success, refusal or cancellation. Subsequent source or
 * database requests return a stale finding. Prepared readers and standalone
 * operations that need no database remain usable.
 */
export interface IAutoMovieCompilerPin extends Pick<AutoMovieCompiler, "model" | "environment" | "motion" | "film"> {
  release(): void;
}
