import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * Take what a result draws, whatever is wrong with it, and note each fault.
 *
 * @param label What the result was asked for, which opens each noted fault.
 * @param faults Where the faults are noted, for whoever shows or checks them.
 * @throws When the result has nothing to draw.
 */
export function takeDrawn<Value, Finding extends IAutoMovieError, Fallback>(
  label: string,
  result: IAutoMovieResult<Value, Finding, Fallback>,
  faults: string[],
): NonNullable<Value | Fallback> {
  const named: string[] = (result.success ? [] : result.errors).map(
    ({ path, reason }) => `${label}: ${path}: ${reason}`,
  );
  const value: Value | Fallback = result.value;
  if (value === null || value === undefined)
    throw new Error([`${label}: nothing is drawn`, ...named].join("\n"));
  faults.push(...named);
  return value;
}
