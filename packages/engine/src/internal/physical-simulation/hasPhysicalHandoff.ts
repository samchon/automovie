import type { IAutoMoviePhysicalHandoff } from "@automovie/interface";

/**
 * Inspect run-owned transitions by segment.
 */
export function hasPhysicalHandoff(
  transitions:
    | readonly (IAutoMoviePhysicalHandoff | undefined)[]
    | undefined,
): boolean {
  return (
    transitions?.some(
      (transition: IAutoMoviePhysicalHandoff | undefined): boolean =>
        transition !== undefined,
    ) === true
  );
}
