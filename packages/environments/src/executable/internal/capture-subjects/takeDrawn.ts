import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieRenderCapture } from "@automovie/render";

import type { IEnvironmentCaptureFault } from "./IEnvironmentCaptureFault";
import { noteFaults } from "./noteFaults";

/**
 * Take what a capture cannot do without, whatever is wrong with it, and note each finding.
 *
 * @param label What the result was asked for.
 * @param faults Where the findings are noted, for whoever shows or checks them.
 * @throws When the result has nothing to draw. The message tells every finding noted so far,
 *   and the cause holds them.
 */
export function takeDrawn<Value, Finding extends IAutoMovieError, Fallback>(
  label: string,
  result: IAutoMovieResult<Value, Finding, Fallback>,
  faults: IEnvironmentCaptureFault[],
): NonNullable<Value | Fallback> {
  const value: NonNullable<Value | Fallback> | null = noteFaults(label, result, faults);
  if (value === null)
    throw new Error(
      [`${label}: nothing is drawn`, ...AutoMovieRenderCapture.findingLines(faults)].join("\n"),
      { cause: faults },
    );
  return value;
}
