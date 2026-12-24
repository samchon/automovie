import type { IAutoMovieCompilerRegistry } from "../../compiler/IAutoMovieCompilerRegistry";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { AutoMovieStagingFindingKind } from "./AutoMovieStagingFindingKind";

/**
 * The answer of a service of the engine: a value, and all that is wrong with it.
 *
 * A success holds everything that was asked. A failure names what is not as it was asked.
 * Where `Fallback` admits a value, a failure brings the best one that could be made, and
 * its caller goes on with it and hands the findings on. `null` is left for a request with
 * which nothing can be done.
 *
 * Findings are listed in the order of the staging and are placed in the author's file when
 * the compiler publishes them.
 */
export type IAutoMovieStagingResult<Value, Fallback = null> = IAutoMovieResult<
  Value,
  IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
  Fallback
>;
