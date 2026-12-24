import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";
import { distinctFindings } from "./distinctFindings";
import { relativeFinding } from "./relativeFinding";

/** Restate the errors of other queries. One that several of them share is told once. */
export function queryErrors(
  results: readonly IAutoMovieResult<unknown, IAutoMovieCompilerFinding, unknown>[],
): readonly IRigFinding[] {
  return distinctFindings(
    results.flatMap((result) =>
      result.success ? [] : result.errors.map(relativeFinding),
    ),
  );
}
