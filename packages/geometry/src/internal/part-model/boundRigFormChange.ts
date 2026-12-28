import type { IAutoMovieRigForm } from "@automovie/interface";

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
  if (rows.length < 2) return 0;
  if (variation > 0) {
    // Positive finite variation continues below; non-positive returns 0.
  } else {
    return 0;
  }
  if (variation < Infinity) {
    // Finite variation continues below.
  } else {
    return Infinity;
  }
  const firstAt: number = rows[0]!.at;
  const lastAt: number = rows[rows.length - 1]!.at;
  if (most <= firstAt || least >= lastAt) return 0;

  let maxSlope: number = 0;
  for (let i: number = 0; i < rows.length - 1; ++i) {
    const a: number = rows[i]!.at;
    const b: number = rows[i + 1]!.at;
    if (b <= least || a >= most) continue;
    const span: number = b - a;
    if (span > 0) {
      // Valid rising row span.
    } else {
      return Infinity;
    }
    const travel: number = rows[i]!.travel;
    if (travel >= 0 && travel < Infinity) {
      // Valid finite non-negative travel bound.
    } else {
      return Infinity;
    }
    const slope: number = travel / span;
    if (slope > maxSlope) maxSlope = slope;
  }
  return maxSlope * variation;
}
