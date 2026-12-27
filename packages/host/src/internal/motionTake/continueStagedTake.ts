import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerStaging,
  IAutoMovieProductionReader,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import type { IResolvedMotionTakeCut } from "./IResolvedMotionTakeCut";

/**
 * Compile the staging of a branch from the state that its original has at the saved second.
 *
 * @param compiler Holds the declarations of the branch, which the staging may name.
 * @param staging What happens after that second. Its second 0 is the saved second.
 * @param original Cut and anchor of the take that goes before.
 * @returns The compiled continuation, `null` only where nothing can be drawn, with all its
 *   findings.
 */
export function continueStagedTake(
  compiler: AutoMovieCompiler,
  staging: IAutoMovieCompilerStaging.IRequest["staging"],
  original: IResolvedMotionTakeCut,
): { value: IAutoMovieStagingCompilation | null; findings: IAutoMovieCompilerFinding[] } {
  const { entryId, filmSecond } = original.occurrence;
  const before: ReturnType<IAutoMovieProductionReader["staging"]> =
    original.production.staging(entryId);
  if (!before.success)
    return { value: null, findings: [...before.errors, ...(before.warnings ?? [])] };
  const compiled: ReturnType<IAutoMovieCompilerStaging["compile"]> = compiler.staging.compile(
    {
      staging,
      continues: { motion: before.value.motion, second: filmSecond },
    },
  );
  return {
    value: compiled.value ?? null,
    findings: [
      ...(before.warnings ?? []),
      ...(compiled.success ? [] : compiled.errors),
      ...(compiled.warnings ?? []),
    ],
  };
}
