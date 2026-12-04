import type { IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewSectionConic } from "../../../geometry/AutoMovieEngineViewSectionConic";

export function length(
  section: IAutoMovieViewSection.ISection,
  axisScale: readonly [number, number] = [1, 1],
): number | null {
  return AutoMovieEngineViewSectionConic.length(section, axisScale);
}
