import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * Take what an answer gives to draw, and write its errors to standard error.
 *
 * An answer with errors can still hold a value that is to be drawn. Only one
 * without any value ends the caller.
 *
 * @param subject What was asked for, as the message names it.
 * @returns The value, with its faults.
 * @throws Error with the findings as its cause when there is no value.
 */
export function takeHumanProduct<T, E extends IAutoMovieError>(
  subject: string, answer: IAutoMovieResult<T, E, T | null>,
): T {
  const errors: readonly E[] = answer.success ? [] : answer.errors;
  const reasons: string = errors.map(({ path, reason }): string => `${path}: ${reason}`).join(" ");
  if (answer.value === null) throw new Error(`Cannot resolve ${subject}: ${reasons}`, { cause: errors });
  if (errors.length) console.error(`${subject} is drawn with errors: ${reasons}`);
  return answer.value;
}
