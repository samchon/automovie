import type { IAutoMovieViolationCollector } from "@automovie/interface";

import { validateRange } from "../validation-diagnostics/validateRange";

/**
 * Append the shared open-lower-bound range finding; scalar work has the
 * diagnostic conversion costs of validateRange and mutates only the borrowed
 * collector.
 */
export function positive(
  out: IAutoMovieViolationCollector,
  path: string,
  label: string,
  value: number,
): void {
  return validateRange(
    value,
    path,
    0,
    Infinity,
    label,
    out.items,
    false,
  );
}
