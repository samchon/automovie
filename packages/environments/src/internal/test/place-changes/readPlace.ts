import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieEnvironmentDeclaration } from "@automovie/interface";

import type { IPlaceReading } from "./IPlaceReading";

/** Compile a place once. Every relation reads this one result. */
export function readPlace(
  compiler: AutoMovieCompiler,
  declaration: IAutoMovieEnvironmentDeclaration,
): IPlaceReading {
  const compiled = compiler.environment.compile(declaration);
  return {
    compiler,
    environment: compiled.value,
    errors: compiled.success ? [] : compiled.errors,
    warnings: compiled.warnings ?? [],
  };
}
