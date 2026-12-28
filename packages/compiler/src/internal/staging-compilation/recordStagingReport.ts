import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieCompilerStagingCompilation as Compilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { findStaging } from "../motion-archive/findStaging";
import { withReport } from "./withReport";

/**
 * Project the report out of a staging compilation result, attributing a missing
 * selection to `staging.report` when the compilation returned no value.
 */
export function projectStagingReport<
  Input extends Compilation.IRequest | ICompilationInput,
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

/**
 * Read the report from the complete compilation within the session.
 *
 * A report request always wants the checked result. Its projection keeps the
 * motion buffers inside the session when only the report crosses the boundary.
 * A compile that skips checks keeps its own key.
 */
export function recordStagingReport<Input extends Compilation.IRequest | ICompilationInput>(
  records: IAutoMovieCompilerRecords,
  run: (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>,
  identity: (input: Input) => string,
): {
  readonly compile: typeof run;
  readonly report: (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport | null>;
} {
  const project = records.record<
    Input,
    IAutoMovieStagingReport,
    AutoMovieStagingFindingKind,
    IAutoMovieStagingReport | null
  >({
    name: "stagingCompilation.reportResult",
    frozen: true,
    settled: true,
    identity,
    compute: (context, input) => projectStagingReport(run, context, input),
  });

  return {
    compile: (context, input) =>
      run(context, input.demand?.report === false ? input : withReport(input)),
    report: (context, input) => project(context, withReport(input)),
  };
}
