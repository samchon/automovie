
import { length as sectionLength } from "../engineViewSectionConic/length";
import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";

/**
 * Measure native-piece arclength, optionally in a diagonal axis-scale metric.
 *
 * Scale magnitudes set the norm; omitted scales keep ordinary length. No error
 * bound is returned. Returns `null` for a failed source, a zero scale, or a
 * quadrature admitting no positive length.
 */
export function length(
  section: IAutoMovieViewSection.ISection,
  axisScale: readonly [number, number] = [1, 1],
): number | null {
  return sectionLength(section, axisScale);
}
