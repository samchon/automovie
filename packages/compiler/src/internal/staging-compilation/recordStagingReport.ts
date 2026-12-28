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
    compute(context, input) {
      const result = run(context, input);
      // A missing selection belongs to the public operation that asked for it.
      if (result.value === null && "id" in input) {
        const found = findStaging(context, input, "staging.report");
        if (!found.success) return found;
      }
      return result.success
        ? { ...result, value: result.value.report }
        : { ...result, value: result.value && result.value.report };
    },
  });

  return {
    compile: (context, input) =>
      run(context, input.demand?.report === false ? input : checked(input)),
    report: (context, input) => project(context, checked(input)),
  };

  function checked(input: Input): Input {
    if (input.demand === undefined) return input;
    const { demand, ...source } = input;
    const { report: _report, ...rest } = demand;
    return {
      ...source,
      ...(Object.keys(rest).length ? { demand: rest } : {}),
    } as Input;
  }
}
