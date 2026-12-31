import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { findStaging } from "../motion-archive/findStaging";

/**
 * Project the report out of a staging compilation result, attributing a missing
 * selection to `staging.report` when the compilation returned no value.
 */
export function projectStagingReport<
  Input extends AutoMovieCompilerStagingCompilation.IRequest | ICompilationInput,
>(
  run: (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>,
  context: IAutoMovieCompilerQueryContext,
  input: Input,
): IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport | null> {
  const result = run(context, input);
  // A missing selection belongs to the public operation that asked for it.
  if (result.value === null && "id" in input) {
    const found = findStaging(context, input, "staging.report");
    if (!found.success) return found;
  }
  return result.success
    ? { ...result, value: result.value.report }
    : { ...result, value: result.value && result.value.report };
}
