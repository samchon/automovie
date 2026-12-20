import type { AutoMovieCompiler } from "../AutoMovieCompiler";

/**
 * Hold one source snapshot across a group of reads.
 *
 * Release it after success, refusal or cancellation. Later requests on
 * this pin return a stale finding. Earlier readers retain their data.
 */
export interface IAutoMovieCompilerPin extends Pick<AutoMovieCompiler, "model" | "environment" | "motion" | "film"> {
  release(): void;
}
