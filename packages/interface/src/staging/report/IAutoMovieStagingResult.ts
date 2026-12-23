import type { IAutoMovieCompilerRegistry } from "../../compiler/IAutoMovieCompilerRegistry";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { AutoMovieStagingFindingKind } from "./AutoMovieStagingFindingKind";

/**
 * The answer of a service of the engine: a value or all its findings.
 *
 * A failure has no value. Findings are listed in the order of the staging and
 * are placed in the author's file when the compiler publishes them.
 */
export type IAutoMovieStagingResult<Value> = IAutoMovieResult<
  Value,
  IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
  null
>;
