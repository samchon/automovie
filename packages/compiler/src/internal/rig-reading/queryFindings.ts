import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";
import { distinctFindings } from "./distinctFindings";
import { relativeFinding } from "./relativeFinding";

/** Restate the errors and the warnings of other queries. One that several of them share is told once. */
export function queryFindings(
  results: readonly IAutoMovieResult<unknown, IAutoMovieCompilerFinding, unknown>[],
): IQueryFindings {
  return {
    errors: distinctFindings(
      results.flatMap((result) =>
        result.success ? [] : result.errors.map(relativeFinding),
      ),
    ),
    warnings: distinctFindings(
      results.flatMap((result) => (result.warnings ?? []).map(relativeFinding)),
    ),
  };
}

/** What other queries found. */
interface IQueryFindings {
  readonly errors: readonly IRigFinding[];
  readonly warnings: readonly IRigFinding[];
}
