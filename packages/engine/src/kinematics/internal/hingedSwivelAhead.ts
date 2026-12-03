

/*
 * Reads of a candidate's actual deferred objective and second key.
 */
export namespace hingedSwivelAhead {
  /*
   * Prepare a tie width for whether a is strictly ahead of b with their
   * overshoots tied: by the deviation, its bucket under a tie width, then the
   * second key.
   */
  export function prepareTied(
    tie?: number,
  ): (a: IScore, b: IScore) => boolean {
    if (tie === undefined)
      return (a: IScore, b: IScore): boolean => {
        const early: number | undefined =
          a.deviation < b.deviation ? exact(a) : undefined;
        if (early !== undefined && early < b.deviation) return true;
        const theirs: number = exact(b);
        if (a.exact !== undefined && a.deviation >= theirs) return false;
        return (early ?? exact(a)) < theirs;
      };

    // With a tie width the deviation is compared by its bucket of that width,
    // which is a total preorder: a band around each pair (`|a - b| <= tie`) is
    // not transitive, so the candidate a fold kept depended on the order the
    // candidates were met in. A bound's bucket never exceeds its exact value's.
    const rank: (deviation: number) => number = prepareRank(tie);
    return (a: IScore, b: IScore): boolean => {
      const early: number | undefined =
        a.deviation < b.deviation ? rank(exact(a)) : undefined;
      if (early !== undefined && early < rank(b.deviation)) return true;
      const theirs: number = rank(exact(b));
      if (a.exact !== undefined && rank(a.deviation) > theirs) return false;
      const mine: number = early ?? rank(exact(a));
      if (mine !== theirs) return mine < theirs;
      return second(a) < second(b);
    };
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
   * Read the exact deviation, or the already exact deviation without a
   * callback.
   */
  export function exact(scored: IScore): number {
    return scored.exact === undefined ? scored.deviation : scored.exact();
  }

  /*
   * Settle the deferred readings of a score where its candidate is made: a
   * legal one's exact deviation and second key are computed here once, and its
   * readers answer them; an illegal one is ranked by its overshoot, so its
   * readers stay deferred. The deviation stays the bound it was.
   */
  export function settle(scored: IScore): IDeferred {
    if (
      (scored.exact === undefined && scored.tiebreak === undefined) ||
      !legal(scored)
    )
      return { exact: scored.exact, tiebreak: scored.tiebreak };
    const deviation: number | undefined = scored.exact?.();
    const key: number | undefined = scored.tiebreak?.();
    return {
      exact: deviation === undefined ? undefined : (): number => deviation,
      tiebreak: key === undefined ? undefined : (): number => key,
    };
  }

  /*
   * Prepare a tie width for the bucket of a deviation under it: `floor(deviation
   * / tie)`, the quantisation `fitChainBend` ranks its residuals by. Monotone,
   * so a lower bound's bucket is at most its exact value's.
   */
  export function prepareRank(tie: number): (deviation: number) => number {
    return (deviation: number): number => Math.floor(deviation / tie);
  }

  /*
   * Read the actual second key; an absent reader means the original zero key.
   */
  export function second(scored: IScore): number {
    return scored.tiebreak === undefined ? 0 : scored.tiebreak();
  }

  /*
   * The deferred readings of a candidate.
   */
  export interface IDeferred {
    /*
     * The exact deviation, or undefined where the deviation is exact.
     */
    exact: (() => number) | undefined;

    /*
     * The second key, or undefined where there is none.
     */
    tiebreak: (() => number) | undefined;
  }

  /*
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
  ): (a: IScore, b: IScore) => boolean {
    const tied: (a: IScore, b: IScore) => boolean =
      hingedSwivelAhead.prepareTied(tie);
    return (a: IScore, b: IScore): boolean => {
      // A legal candidate is ahead of an illegal one whatever their deviations,
      // and two legal ones tie at zero: legality alone, which a candidate may
      // know more cheaply than its overshoot (`positive`), decides these.
      if (a.positive !== undefined || b.positive !== undefined) {
        const legal: boolean = hingedSwivelAhead.legal(a);
        if (legal !== hingedSwivelAhead.legal(b)) return legal;
        if (legal) return tied(a, b);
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
}

/*
 * Scalar score supplied by the articulation's bounded search.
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
   * Pure optional second key under the same unchanged objective.
   */
  tiebreak?: () => number;
}

/*
 * Existing positive-overshoot chart rounding, degrees; zero never uses a band.
 */
const OVERSHOOT_ROUNDING: number = 1e-9;
