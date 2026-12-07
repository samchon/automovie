import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

import type { IEquineLateralSpan } from "./IEquineLateralSpan";
import type { IEquineLateralWindow } from "./IEquineLateralWindow";
import { spansOfEquineLateral } from "./spansOfEquineLateral";

/**
 * The body's heading offset from the travel heading at a film second.
 * @param windows The admitted figures.
 * @returns The reader of the film second: degrees, positive to the left;
 * zero outside every figure.
 */
export function prepareHeadingEquineLateral(
  windows: readonly IEquineLateralWindow[],
): (t: number) => number {
  const holding: (t: number) => IEquineLateralSpan | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining(
      spansOfEquineLateral(windows),
    );
  return (t: number): number => {
    // A figure holds the seconds strictly inside both of its ends.
    const span: IEquineLateralSpan | undefined = holding(t);
    if (span === undefined || t <= span.start) return 0;
    return span.window.yaw * span.entered(t);
  };
}
