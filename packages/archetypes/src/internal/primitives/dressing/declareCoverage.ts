import type { IAutoMovieGarmentCoverage } from "@automovie/interface";

/** Declare coverage regions and standoff bounds without evaluating coverage. */
export function declareCoverage(
  input: IAutoMovieGarmentCoverage,
): IAutoMovieGarmentCoverage {
  return { ...input };
}
