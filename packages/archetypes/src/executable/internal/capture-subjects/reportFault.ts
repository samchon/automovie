import { findingLines } from "@automovie/config/findings";

import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";

/** Distinguish findings across the result before reporting each by severity. */
export function reportFault(faults: readonly IArchetypeCaptureFault[]): void {
  const lines = findingLines(faults);
  faults.forEach(({ finding }, index) => {
    if (finding.severity === "error") console.error(lines[index]);
    else console.warn(lines[index]);
  });
}
