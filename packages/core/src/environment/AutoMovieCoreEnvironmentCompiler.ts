import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieError,
  IAutoMovieFurnishingRelation,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IEnvironmentMemory } from "../internal/environment-compiler/IEnvironmentMemory";
import { checkFurnishingRelations } from "../internal/environment-compiler/checkFurnishingRelations";
import { compileEnvironment } from "../internal/environment-compiler/compileEnvironment";
import { createEnvironmentMemory } from "../internal/environment-compiler/createEnvironmentMemory";

/** Computes places from what their authors declare. */
export namespace AutoMovieCoreEnvironmentCompiler {
  /** A relation that cannot be translated into a placement. */
  export interface IRelationFinding {
    readonly kind: "parameter";
    readonly axis: string;
    readonly value: unknown;
    readonly reason: string;
    readonly fix: string;
  }

  /**
   * Check references, wall continuity and distances before resolving placements.
   * @param pieces Room pieces in authoring order.
   * @param overrides Absolute replacements keyed by role.
   * @returns Every conflict in the relations still in effect.
   */
  export function checkRelations(
    pieces: Readonly<Record<string, { readonly place: IAutoMovieFurnishingRelation }>>,
    overrides: Readonly<Record<string, unknown>>,
  ): IRelationFinding[] {
    return checkFurnishingRelations(pieces, overrides);
  }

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
   * what `compile` gives. Contents are compared by what they declare, and
   * supplied models by identity, so replace one to change it.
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
