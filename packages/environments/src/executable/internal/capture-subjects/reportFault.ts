import { AutoMovieRenderCapture } from "@automovie/render";

import type { IEnvironmentCaptureFault } from "./IEnvironmentCaptureFault";

/** Distinguish findings across the result before reporting each by severity. */
export function reportFault(faults: readonly IEnvironmentCaptureFault[]): void {
  const lines = AutoMovieRenderCapture.findingLines(faults);
  faults.forEach(({ finding }, index) => {
    if (finding.severity === "error") console.error(lines[index]);
    else console.warn(lines[index]);
  });
}
