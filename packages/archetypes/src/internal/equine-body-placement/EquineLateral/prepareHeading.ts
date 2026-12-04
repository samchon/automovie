import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IWindow } from "./IWindow";
import type { ISpan } from "./ISpan";
import { spansOf } from "./spansOf";

/**
 * The body's heading offset from the travel heading at a film second.
 * Parameter windows: The admitted figures.
 * Returns: The reader of the film second: degrees, positive to the left;
 * zero outside every figure.
 */
export function prepareHeading(
  windows: readonly IWindow[],
): (t: number) => number {
  const holding: (t: number) => ISpan | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(spansOf(windows));
  return (t: number): number => {
    // A figure holds the seconds strictly inside both of its ends.
    const span: ISpan | undefined = holding(t);
    if (span === undefined || t <= span.start) return 0;
    return span.window.yaw * span.entered(t);
  };
}
