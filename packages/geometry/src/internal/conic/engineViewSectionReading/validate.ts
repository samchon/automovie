
import { patchMatches } from "./patchMatches";
import { samePrimal } from "./samePrimal";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";

/**
 * Check source data against its copied numeric geometry.
 *
 * `null` certifies this metadata check, not pole regularity or derivative
 * accuracy.
 */
export function validate(
  prepared: IAutoMovieViewSectionField.IPrepared,
): string | null {
  const source: IAutoMovieViewConic.ICurve<IAutoMovieConicFieldJet.IJet> =
    prepared.source;
  const geometry: IAutoMovieViewConic.ICurve = prepared.geometry;
  if (source.failure !== null || geometry.failure !== null)
    return source.failure ?? geometry.failure;
  if (source.quarters.length !== 4 || geometry.quarters.length !== 4)
    return "The section field requires four explicit source and numeric quarters.";
  for (let q: number = 0; q < 4; q++) {
    const a: IAutoMovieViewConic.IQuarter<IAutoMovieConicFieldJet.IJet> =
      source.quarters[q]!;
    const b: IAutoMovieViewConic.IQuarter = geometry.quarters[q]!;
    if (
      !samePrimal(a.extents[0], b.extents[0]) ||
      !samePrimal(a.extents[1], b.extents[1]) ||
      !samePrimal(a.shoulder, b.shoulder) ||
      b.extents[0] <= 0 ||
      b.extents[1] <= 0 ||
      b.shoulder <= 0 ||
      b.shoulder >= 1 ||
      !samePrimal(a.guides[0], b.guides[0]) ||
      !samePrimal(a.guides[1], b.guides[1]) ||
      !samePrimal(a.curvatures[0], b.curvatures[0]) ||
      !samePrimal(a.curvatures[1], b.curvatures[1]) ||
      !patchMatches(a.start, b.start) ||
      !patchMatches(a.end, b.end)
    )
      return `The section field's source and numeric quarter ${q} are malformed or differ.`;
  }
  return null;
}
