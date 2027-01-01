import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

import type { IEnvironmentCaptureFault } from "./IEnvironmentCaptureFault";

/**
 * Note each finding of a result and give its value, or null where it has none.
 *
 * Errors come before warnings, as the result lists them. A finding that an earlier operation
 * already told in every field is not noted again.
 *
 * @param label What the result was asked for.
 * @param faults Where the findings are noted, for whoever shows or checks them.
 */
export function noteFaults<Value, Finding extends IAutoMovieError, Fallback>(
  label: string,
  result: IAutoMovieResult<Value, Finding, Fallback>,
  faults: IEnvironmentCaptureFault[],
): NonNullable<Value | Fallback> | null {
  const next = AutoMovieRenderCapture.appendFindings<IAutoMovieError>(
    faults, label, result,
  );
  for (let i = faults.length; i < next.length; ++i) faults.push(next[i]!);
  const value: Value | Fallback = result.value;
  return value ?? null;
}
