import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISpanWork } from "./ISpanWork";

/**
 * Is the first join of this refinement the failed choice already played?
 *
 * The correction owner supplies a prior attempt only for the same span,
 * input movement and clock in this preparation. Its entire knot sequence
 * must recur, including both rates at each seam. The new interior poses
 * and the join that includes them are always solved.
 */
export function canKeepJoin(
  work: ISpanWork,
  knots: readonly ISolvedKnot[],
  prior?: ISpanWork,
): boolean {
  return prior !== undefined && prior.span === work.span &&
    prior.knots === work.knots && prior.corrections === work.corrections &&
    prior.under === work.under && !prior.copied && prior.findings.length === 0 &&
    prior.between.length === 0 && knots.length >= 2 && knots.length === prior.knots.length &&
    knots.every((knot, i) => knot === prior.knots[i] && knot.yields === undefined) &&
    work.span.unknowns.every(({ root }) => !root);
}
