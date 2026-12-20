/**
 * Wrap a construction parameter at the precision of one whole period.
 *
 * The mesh ledger and its spline support share the rounding of
 * `((value % period) + period) % period`. Even a positive phase just below
 * a knot can round onto that knot when translated by a period. The shifted
 * remainder lies in [0, 2 * period], so subtraction removes the second
 * division. Rounding to the upper endpoint closes the seam at zero.
 */
export function constructionPhase(value: number, period: number): number {
  const remainder = value > -period && value < period ? value : value % period;
  const shifted = remainder + period;
  if (shifted < period) return shifted;
  const phase = shifted - period;
  return phase === period ? 0 : phase;
}
