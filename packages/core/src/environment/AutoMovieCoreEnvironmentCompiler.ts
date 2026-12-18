import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IEnvironmentMemory } from "../internal/environment-compiler/IEnvironmentMemory";
import { compileEnvironment } from "../internal/environment-compiler/compileEnvironment";
import { createEnvironmentMemory } from "../internal/environment-compiler/createEnvironmentMemory";

/** Computes places from what their authors declare. */
export namespace AutoMovieCoreEnvironmentCompiler {
  /**
   * Compute a declared place.
   *
   * Every frame, wall, floor, ground, model and anchor is computed here from the
   * declared data. Entries with equal contents share one computation, and the
   * order of the entries states nothing about dependency.
   *
   * @param declaration What the author states about the place.
   * @returns The place, or every finding. A finding names the entry and the part
   *   of it, with the measured error. Nothing is moved, shrunk or left out to
   *   make a declaration fit.
   */
  export function compile(
    declaration: IAutoMovieEnvironmentDeclaration,
  ): IAutoMovieResult<IAutoMovieCompiledEnvironment, IAutoMovieError, null> {
    return compileEnvironment(declaration, createEnvironmentMemory());
  }

  /**
   * Prepare a compiler for a place that is edited.
   *
   * It keeps what it computed for the last declaration. A later one computes only
   * the entries whose content, place or references changed, and its result equals
   * what `compile` gives. Supplied models are compared by identity, so replace
   * one to change it.
   *
   * @returns A function that computes each declaration as `compile` does.
   */
  export function prepare(): typeof compile {
    const memory: IEnvironmentMemory = createEnvironmentMemory();
    return (
      declaration: IAutoMovieEnvironmentDeclaration,
    ): IAutoMovieResult<IAutoMovieCompiledEnvironment, IAutoMovieError, null> =>
      compileEnvironment(declaration, memory);
  }
}
