import type { IAutoMovieErrorBase, IAutoMovieResult } from "@automovie/interface";

/** An answer about a thing, with what is wrong in that thing before what the question met. */
export function beside<Value, Finding extends IAutoMovieErrorBase>(
  thing: IAutoMovieResult<unknown, Finding, unknown>,
  answer: IAutoMovieResult<Value, Finding, Value | null>,
): IAutoMovieResult<Value, Finding, Value | null> {
  if (thing.success && !thing.warnings?.length) return answer;
  const warnings: Finding[] = [
    ...(thing.warnings ?? []),
    ...(answer.warnings ?? []),
  ];
  if (thing.success) return { ...answer, warnings };
  return {
    success: false,
    value: answer.value,
    errors: [...thing.errors, ...(answer.success ? [] : answer.errors)],
    ...(warnings.length ? { warnings } : {}),
  };
}
