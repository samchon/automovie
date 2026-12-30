import type { IAutoMovieRigForm } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { upperSum } from "../shape-separation/upperSum";

/**
 * Compute a sound upper bound in metres on the total surface travel of a changing
 * rig form over a span where its driving channel stays within `[least, most]`
 * and has total variation `variation` (`integral |dc/dt| dt`).
 *
 * Because the local maximum Lipschitz constant over any sub-interval `[a, b]` of
 * `[least, most]` is at most the maximum Lipschitz constant over `[least, most]`,
 * multiplying that maximum slope by `variation` is subadditive across splits and
 * bounds reversals and interior bulges.
 */
export function boundRigFormChange(
  form: IAutoMovieRigForm,
  least: number,
  most: number,
  variation: number,
): number {
  const { rows } = form;
  if (rows.length < 2 || variation <= 0 || most <= rows[0]!.at ||
      least >= rows[rows.length - 1]!.at) return 0;

  // The rows are strictly ordered. Only segments whose interiors intersect
  // the channel interval can contribute travel, including after a reversal.
  let low = 0;
  let high = rows.length - 1;
  while (high - low > 1) {
    const mid = low + Math.floor((high - low) / 2);
    if (rows[mid]!.at <= least) low = mid;
    else high = mid;
  }
  let maxSlope = 0;
  for (let i = low; i < rows.length - 1; ++i) {
    const { at, travel } = rows[i]!;
    if (at >= most) break;
    if (travel === 0) continue;
    const span = -upperSum(at, -rows[i + 1]!.at);
    if (span <= 0 || travel < 0) return Infinity;
    maxSlope = Math.max(maxSlope, roundUp(travel / span));
  }
  return maxSlope === 0 ? 0 : roundUp(maxSlope * variation);
}

/** Enclose a positive quotient or product, including rounding to zero or overflow. */
function roundUp(value: number): number {
  return value >= Number.MAX_VALUE ? Infinity : adjacentFloat64(value, true);
}
