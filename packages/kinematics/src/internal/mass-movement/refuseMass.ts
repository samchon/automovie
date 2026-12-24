import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResult,
} from "@automovie/interface";

import { stagedFinding } from "../staged-motion/stagedFinding";

/** One finding about a common mass: which input, what was asked of it and what helps. */
export function refuseMass(
  producer: string,
  kind: AutoMovieStagingFindingKind,
  value: number | readonly number[] | null,
  expected: string,
  reason: string,
  fix: string,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>> {
  return {
    success: false,
    value: null,
    errors: [stagedFinding(producer, { kind, value, expected, reason, fix })],
  };
}
