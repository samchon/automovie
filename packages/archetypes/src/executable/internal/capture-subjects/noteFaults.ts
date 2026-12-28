import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";

/**
 * Note each finding of a result and give its value, or null where it has none.
 *
 * Errors come before warnings, as the result lists them. A finding that an earlier operation
 * already told is not noted again.
 *
 * @param label What the result was asked for.
 * @param faults Where the findings are noted, for whoever shows or checks them.
 */
export function noteFaults<Value, Finding extends IAutoMovieError, Fallback>(
  label: string,
  result: IAutoMovieResult<Value, Finding, Fallback>,
  faults: IArchetypeCaptureFault[],
): NonNullable<Value | Fallback> | null {
  for (const finding of [
    ...(result.success ? [] : result.errors),
    ...(result.warnings ?? []),
  ])
    if (!faults.some((fault) => isSame(fault.finding, finding)))
      faults.push({ label, finding });
  const value: Value | Fallback = result.value;
  return value ?? null;
}

function isSame(a: IAutoMovieError, b: IAutoMovieError): boolean {
  return a.domain === b.domain && a.kind === b.kind && a.severity === b.severity &&
    a.path === b.path && a.reason === b.reason;
}
