import type { IHingedSwivelScore } from "./IHingedSwivelScore";
import { OVERSHOOT_ROUNDING } from "./OVERSHOOT_ROUNDING";
import { isHingedSwivelLegal } from "./isHingedSwivelLegal";
import { prepareTiedHingedSwivelComparison } from "./prepareTiedHingedSwivelComparison";

/**
 * Prepare the comparison of actual hinged swivel candidates under the articulation's existing
 * legality, deferred deviation and optional second-key policy. Zero legality
 * remains exact; only two positive overshoots within 1e-9 degree tie. A lazy
 * deviation is a certified lower bound, so an already decisive bound can spare
 * the other candidate's exact objective. With a tie width, two
 * deviations are one when they fall in the same bucket of that width (`prepareRank`),
 * and the second key decides between them: the comparison is then a total
 * preorder, so the first of equals a fold keeps does not depend on which pairs
 * happened to be compared. A fixed positive excess may vary only in clinical
 * decomposition's last digits across swivels. Ranking those digits once
 * separated mirrored poses by fourteen degrees; the existing positive-only band
 * prevents that while keeping every legal zero ahead of even a tiny actual
 * violation.
 * Parameter tie: Positive width of the deviation's buckets, its own unit; omitted,
 * compare deviations strictly.
 * Returns: A reader of whether the candidate proposed ahead, with a pure
 * unchanged objective, is strictly ahead of the existing one under the same
 * score and target; complete ties retain the existing one.
 *
 * A candidate whose overshoot is bounded from below (`floor`) at or above the
 * other's overshoot has an overshoot either past the other's or tied with it,
 * so it is ahead only where the deviations put it ahead as a tie would; where
 * they do not, it is behind without its overshoot read. The answer is the one
 * reading both overshoots gives, and an admitted incumbent (overshoot 0) spares
 * the overshoot of every candidate whose deviation does not beat it: the sweep
 * reads candidates nearest first in effect, stopping each at its deviation.
 * Legality decides first where the two differ or are both legal, as the
 * overshoots would (zero ahead of any positive, zero tied with zero), so a
 * candidate that tells its legality (`positive`) has its overshoot read only
 * against another illegal one.
 */
export function prepareHingedSwivelAhead(
  tie?: number,
): (a: IHingedSwivelScore, b: IHingedSwivelScore) => boolean {
  const tied: (a: IHingedSwivelScore, b: IHingedSwivelScore) => boolean =
    prepareTiedHingedSwivelComparison(tie);
  return (a: IHingedSwivelScore, b: IHingedSwivelScore): boolean => {
    // A legal candidate is ahead of an illegal one whatever their deviations,
    // and two legal ones tie at zero: legality alone, which a candidate may
    // know more cheaply than its overshoot (`positive`), decides these.
    // Test `b` first so an already-legal incumbent spares `a`'s legality probe
    // whenever `a`'s deviation does not beat `b`.
    if (a.positive !== undefined || b.positive !== undefined) {
      const bLegal: boolean = isHingedSwivelLegal(b);
      if (bLegal) {
        if (!tied(a, b)) return false;
        return isHingedSwivelLegal(a);
      }
      if (isHingedSwivelLegal(a)) return true;
    }
    if (a.floor !== undefined && a.floor >= b.overshoot && !tied(a, b))
      return false;
    const level: boolean =
      a.overshoot === b.overshoot ||
      (a.overshoot > 0 &&
        b.overshoot > 0 &&
        Math.abs(a.overshoot - b.overshoot) <= OVERSHOOT_ROUNDING);
    if (!level) return a.overshoot < b.overshoot;
    return tied(a, b);
  };
}
