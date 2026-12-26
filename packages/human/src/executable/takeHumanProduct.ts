import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * Take what an answer gives to draw, and write its errors to standard error.
 *
 * An answer with errors can still hold a value that is to be drawn. Only one
 * without any value ends the caller.
 *
 * @param subject What was asked for, as the message names it.
 * @returns The value, with its faults.
 * @param required Whether the capture needs a successful product.
 * @throws Error with the product as its cause for an incomplete required result.
 */
export function takeHumanProduct<T, E extends IAutoMovieError>(
  subject: string, answer: IAutoMovieResult<T, E, T | null>, required: boolean = false,
): T {
  const errors: readonly E[] = answer.success ? [] : answer.errors;
  const reasons: string = errors.map(({ path, reason }): string => `${path}: ${reason}`).join(" ");
  if (required && !answer.success)
    throw new Error(`Cannot resolve ${subject}: ${reasons}`, { cause: answer });
  for (const { path, reason } of answer.warnings ?? [])
    console.warn(`${subject} at ${path}: ${reason}`);
  if (answer.value === null) throw new Error(`Cannot resolve ${subject}: ${reasons}`, { cause: errors });
  if (errors.length) console.error(`${subject} is drawn with errors: ${reasons}`);
  return answer.value;
}
