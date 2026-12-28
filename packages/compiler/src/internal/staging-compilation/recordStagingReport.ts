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
import { projectStagingReport } from "./projectStagingReport";
import { withReport } from "./withReport";

/**
 * Normalize compile and report requests so checked calls share one cached
 * compilation record and one cached report projection without rebuilding a draft.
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
