/**
 * Find the largest share in `[0, 1]` whose signed permission margin is nonnegative, within
 * `shareTolerance`, using bracketed Illinois secant with a midpoint safeguard.
 *
 * Returns `1` when `marginOf(1) >= 0`, `0` when `marginOf(0) < 0`, and otherwise a value `low`
 * with `marginOf(low) >= 0` and an unpermitted point within `shareTolerance` above `low`.
 *
 * @param marginOf Continuous signed permission margin (`>= 0` when permitted, `< 0` when violated).
 * @param shareTolerance Positive stopping width derived from the declared coordinate tolerances.
 */
export function findPermittedShare(
  marginOf: (share: number) => number,
  shareTolerance: number,
): number {
  let fHigh: number = marginOf(1);
  if (fHigh >= 0) return 1;
  let fLow: number = marginOf(0);
  if (fLow < 0) return 0;

  let low: number = 0;
  let high: number = 1;
  let tol: number = shareTolerance > 0 ? shareTolerance : 0;
  // Preserve the previous side to detect one-sided stalls for the Illinois weight halving.
  let staleSide: -1 | 0 | 1 = 0;
  let staleCount: number = 0;
  let lastWidth: number = 1;
  let stalledSteps: number = 0;

  while (high - low > tol) {
    const width: number = high - low;
    const midDefault: number = low + width / 2;
    if (midDefault <= low || midDefault >= high) break;

    let candidate: number;
    if (stalledSteps >= 2 || fLow === fHigh) {
      candidate = midDefault;
      stalledSteps = 0;
    } else if (fLow === 0) {
      candidate = Math.min(low + 0.5 * tol, midDefault);
    } else {
      const weightLow: number = staleSide === -1 && staleCount >= 2 ? fLow * Math.pow(0.5, staleCount - 1) : fLow;
      const weightHigh: number = staleSide === 1 && staleCount >= 2 ? fHigh * Math.pow(0.5, staleCount - 1) : fHigh;
      const denom: number = weightLow - weightHigh;
      const secant: number = denom !== 0
        ? low + (weightLow * width) / denom
        : midDefault;
      if (secant <= low)
        candidate = tol > 0 ? Math.min(low + 0.5 * tol, midDefault) : midDefault;
      else if (secant >= high)
        candidate = tol > 0 ? Math.max(high - 0.5 * tol, midDefault) : midDefault;
      else
        candidate = secant;
    }

    if (candidate <= low || candidate >= high) candidate = midDefault;
    if (candidate <= low || candidate >= high) break;

    const fMid: number = marginOf(candidate);
    if (fMid >= 0) {
      low = candidate;
      fLow = fMid;
      if (staleSide === 1) staleCount += 1;
      else {
        staleSide = 1;
        staleCount = 1;
      }
    } else {
      high = candidate;
      fHigh = fMid;
      if (staleSide === -1) staleCount += 1;
      else {
        staleSide = -1;
        staleCount = 1;
      }
    }
    const nextWidth: number = high - low;
    if (nextWidth > 0.5 * lastWidth) stalledSteps += 1;
    else {
      stalledSteps = 0;
      lastWidth = nextWidth;
    }
  }
  return low;
}
