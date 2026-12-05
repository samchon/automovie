import type { IAutoMovieCurveLengthMeasurement64, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewSectionConic } from "../../../geometry/AutoMovieEngineViewSectionConic";

/**
 * Measure two target refinements of the same mapped source.
 *
 * Throws when either refinement admits no length.
 */
export function measure(
  section: IAutoMovieViewSection.ISection,
  axisScale: readonly [number, number] = [1, 1],
): IAutoMovieCurveLengthMeasurement64 {
  const coarse: number | null = AutoMovieEngineViewSectionConic.length(
    section,
    axisScale,
  );
  const fine: number | null = AutoMovieEngineViewSectionConic.length(
    section,
    axisScale,
    5e-8,
  );
  if (coarse === null || fine === null)
    throw new Error(
      `View section has no admitted native length in the metric [${axisScale.join(", ")}]`,
    );
  return { lengthMm: fine, differenceMm: Math.abs(fine - coarse) };
}
