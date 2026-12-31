import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieEnvironmentLayout } from "@automovie/environments";

import { environmentCompiler } from "./environmentCompiler";

/** Compile a one-shot layout without mutating the module. */
export function compileEnvironment(
  declaration: Omit<IAutoMovieEnvironmentDeclaration, "type">,
): IAutoMovieResult<
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">,
  IAutoMovieCompiledEnvironment | null
> {
  return environmentCompiler.environment.compile(
    AutoMovieEnvironmentLayout.create(declaration),
  );
}
