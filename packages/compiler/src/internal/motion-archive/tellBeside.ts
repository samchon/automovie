import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Put further findings before those of an answer. An error among them makes it a failure that keeps its value. */
export function tellBeside<Value>(
  answer: IAutoMovieStagingResult<Value, Value | null>,
  findings: readonly Finding[],
): IAutoMovieStagingResult<Value, Value | null> {
  if (findings.length === 0) return answer;
  const errors: readonly Finding[] = [
    ...findings.filter(({ severity }) => severity === "error"),
    ...(answer.success ? [] : answer.errors),
  ];
  const warnings: readonly Finding[] = [
    ...findings.filter(({ severity }) => severity !== "error"),
    ...(answer.warnings ?? []),
  ];
  const beside: { readonly warnings?: readonly Finding[] } = warnings.length > 0
    ? { warnings }
    : {};
  return errors.length > 0
    ? { success: false, value: answer.value, errors, ...beside }
    : { ...answer, ...beside };
}

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
