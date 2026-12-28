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
import { withReport } from "./withReport";

/**
 * Record the standalone staging report directly without wrapping or re-freezing `motion`.
 *
 * A report request always wants the checked result while reusing the cached `played` and
 * `stagingCompilation.report` records shared with `compile`.
 */
export function recordStagingReport<Input extends Compilation.IRequest | ICompilationInput>(
  records: IAutoMovieCompilerRecords,
  run: (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>,
  report: (
    context: IAutoMovieCompilerQueryContext,
    input: Input,
  ) => IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport | null>,
  identity: (input: Input) => string,
): {
  readonly compile: typeof run;
  readonly report: typeof report;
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
    compute: (context, input) => report(context, input),
  });

  return {
    compile: (context, input) =>
      run(context, input.demand?.report === false ? input : withReport(input)),
    report: (context, input) => project(context, withReport(input)),
  };
}
