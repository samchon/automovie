/*
 * Compare actual hinged swivel candidates under the articulation's existing
 * legality, deferred deviation and optional second-key policy. Zero legality
 * remains exact; only two positive overshoots within 1e-9 degree tie. A lazy
 * deviation is a certified lower bound, so an already decisive bound can spare
 * the other candidate's exact objective. Exact and second-key readers retain
 * their completed value on the same candidate record. With a tie width, two
 * deviations are one when they fall in the same bucket of that width (`rank`),
 * and the second key decides between them: the comparison is then a total
 * preorder, so the first of equals a fold keeps does not depend on which pairs
 * happened to be compared. A fixed positive excess may vary only in clinical
 * decomposition's last digits across swivels. Ranking those digits once
 * separated mirrored poses by fourteen degrees; the existing positive-only band
 * prevents that while keeping every legal zero ahead of even a tiny actual
 * violation.
 * Parameter a: Candidate proposed ahead of b, with a pure unchanged objective.
 * Parameter b: Existing candidate under the same score and target.
 * Parameter tie: Positive width of the deviation's buckets, its own unit; omitted,
 * compare deviations strictly.
 * Returns: Whether a is strictly ahead; complete ties retain b.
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
export function hingedSwivelAhead(a: IScore, b: IScore, tie?: number): boolean {
  // A legal candidate is ahead of an illegal one whatever their deviations,
  // and two legal ones tie at zero: legality alone, which a candidate may
  // know more cheaply than its overshoot (`positive`), decides these.
  if (a.positive !== undefined || b.positive !== undefined) {
    const legal: boolean = hingedSwivelAhead.legal(a);
    if (legal !== hingedSwivelAhead.legal(b)) return legal;
    if (legal) return hingedSwivelAhead.tied(a, b, tie);
  }
  if (
    a.floor !== undefined &&
    a.floor >= b.overshoot &&
    !hingedSwivelAhead.tied(a, b, tie)
  )
    return false;
  const tied: boolean =
    a.overshoot === b.overshoot ||
    (a.overshoot > 0 &&
      b.overshoot > 0 &&
      Math.abs(a.overshoot - b.overshoot) <= OVERSHOOT_ROUNDING);
  if (!tied) return a.overshoot < b.overshoot;
  return hingedSwivelAhead.tied(a, b, tie);
}

/*
 * The deviation's comparison of two candidates whose overshoots tie
 * (`hingedSwivelAhead.tied`).
 */
function tiedAhead(a: IScore, b: IScore, tie?: number): boolean {
  if (tie === undefined) {
    if (a.deviation < b.deviation && hingedSwivelAhead.exact(a) < b.deviation)
      return true;
    const theirs: number = hingedSwivelAhead.exact(b);
    if (a.exact !== undefined && a.deviation >= theirs) return false;
    return hingedSwivelAhead.exact(a) < theirs;
  }

  // With a tie width the deviation is compared by its bucket of that width,
  // which is a total preorder: a band around each pair (`|a - b| <= tie`) is
  // not transitive, so the candidate a fold kept depended on the order the
  // candidates were met in. A bound's bucket never exceeds its exact value's.
  if (
    a.deviation < b.deviation &&
    hingedSwivelAhead.rank(hingedSwivelAhead.exact(a), tie) <
      hingedSwivelAhead.rank(b.deviation, tie)
  )
    return true;
  const theirs: number = hingedSwivelAhead.rank(
    hingedSwivelAhead.exact(b),
    tie,
  );
  if (
    a.exact !== undefined &&
    hingedSwivelAhead.rank(a.deviation, tie) > theirs
  )
    return false;
  const mine: number = hingedSwivelAhead.rank(hingedSwivelAhead.exact(a), tie);
  if (mine !== theirs) return mine < theirs;
  return hingedSwivelAhead.second(a) < hingedSwivelAhead.second(b);
}

/*
 * Shared reads of a candidate's actual deferred objective and second key.
 */
export namespace hingedSwivelAhead {
  /*
   * Whether a is strictly ahead of b with their overshoots tied: by the
   * deviation, its bucket under a tie width, then the second key.
   */
  export function tied(a: IScore, b: IScore, tie?: number): boolean {
    return tiedAhead(a, b, tie);
  }

  /*
   * Whether a candidate's overshoot is 0: read from its `positive` where it
   * gives one, which agrees with the overshoot, else from the overshoot.
   */
  export function legal(scored: IScore): boolean {
    return scored.positive === undefined
      ? scored.overshoot === 0
      : !scored.positive();
  }

  /*
   * Read the exact deviation once, or the already exact deviation without a
   * callback.
   */
  export function exact(scored: IScore): number {
    if (scored.exact === undefined) return scored.deviation;
    if (scored.known === undefined) scored.known = scored.exact();
    return scored.known;
  }

  /*
   * The bucket of a deviation under a tie width: `floor(deviation / tie)`, the
   * quantisation `fitChainBend` ranks its residuals by. Monotone, so a lower
   * bound's bucket is at most its exact value's.
   */
  export function rank(deviation: number, tie: number): number {
    return Math.floor(deviation / tie);
  }

  /*
   * Read the actual second key once; an absent reader means the original zero
   * key.
   */
  export function second(scored: IScore): number {
    if (scored.tiebreak === undefined) return 0;
    if (scored.second === undefined) scored.second = scored.tiebreak();
    return scored.second;
  }
}

/*
 * Scalar score state supplied and retained by the articulation's bounded
 * search.
 */
interface IScore {
  /*
   * Actual legality excess in degrees, compared first.
   */
  overshoot: number;
  /*
   * Certified lower bound of the overshoot, known without reading it.
   */
  floor?: number;
  /*
   * Whether the overshoot is above 0, agreeing with it, where that is cheaper
   * to learn than the overshoot itself.
   */
  positive?: () => boolean;
  /*
   * Actual deviation, or its certified lower bound when exact is supplied.
   */
  deviation: number;
  /*
   * Pure exact deviation under this candidate's unchanged objective.
   */
  exact?: () => number;
  /*
   * Completed actual exact reading.
   */
  known?: number;
  /*
   * Pure optional second key under the same unchanged objective.
   */
  tiebreak?: () => number;
  /*
   * Completed actual second key.
   */
  second?: number;
}

/*
 * Existing positive-overshoot chart rounding, degrees; zero never uses a band.
 */
const OVERSHOOT_ROUNDING: number = 1e-9;
