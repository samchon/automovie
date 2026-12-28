import type { AutoMovieCompilerStagingCompilation as Compilation } from "../../services/AutoMovieCompilerStagingCompilation";

/** Ask for the checked result, in the one form that an input without a demand for a report has too. */
export function withReport<Input extends Pick<Compilation.IRequest, "demand">>(input: Input): Input {
  if (input.demand === undefined) return input;
  const { demand, ...source } = input;
  const { report: _report, ...rest } = demand;
  return {
    ...source,
    ...(Object.keys(rest).length ? { demand: rest } : {}),
  } as Input;
}
