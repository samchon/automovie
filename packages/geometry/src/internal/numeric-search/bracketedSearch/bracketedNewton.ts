/**
 * Find the root of a function that rises or falls throughout a bracket, by Newton's method kept
 * inside it.
 *
 * A step that leaves the bracket, or is over half as long as the one before, gives way to the
 * middle. So a flat function costs no more than twice what bisection does, and any
 * other one gains about twice as many digits per read (Press et al., Numerical Recipes in C, 1992,
 * section 9.4). A value within its rounding takes one last step, which stays only if it is closer.
 *
 * @param read The value with its derivative, and the rounding of the value.
 * @param rises Whether the value is negative at `low` and positive at `high`, or the reverse.
 * @param resolution The least step worth taking. Zero goes on to the rounding of the value.
 */
export function bracketedNewton(
  read: (at: number) => { readonly value: number; readonly slope: number; readonly noise: number },
  low: number,
  high: number,
  rises: boolean,
  resolution: number = 0,
): number {
  let step: number = high - low;
  let at: number = low + step / 2;
  let within: { readonly at: number; readonly value: number } | null = null;
  let probe: { readonly target: number; readonly below: boolean } | null = null;
  let prevNewtonAbs: number | null = null;
  while (at > low && at < high) {
    const { value, slope, noise } = read(at);
    if (within !== null) return Math.abs(value) < Math.abs(within.value) ? at : within.at;
    if (value === 0) return at;
    const below: boolean = value < 0 === rises;
    if (below) low = at;
    else high = at;
    if (probe !== null) {
      const target: number = probe.target;
      const flipped: boolean = below !== probe.below;
      probe = null;
      if (flipped || high - low <= resolution)
        return Math.max(low, Math.min(high, target));
      // A resolution-width probe did not flip the sign across the root; bisect to halve the bracket.
      prevNewtonAbs = null;
      step = (high - low) / 2;
      at = low + step;
      continue;
    }
    if (high - low <= resolution) return low + (high - low) / 2;
    const next: number = at - value / slope;
    const moved: number = Math.abs(next - at);
    const inside: boolean = next > low && next < high;
    const absValue: number = Math.abs(value);
    if (absValue <= noise) {
      if (!inside) return at;
      within = { at, value };
      at = next;
    } else if (resolution > 0 && moved <= resolution / 2) {
      // Accept immediately only after a confirmed superlinear Newton contraction
      // (both step and residual shrank by >= 4x, ruling out cliffs and multiple roots).
      if (
        prevNewtonAbs !== null &&
        inside &&
        moved <= 0.25 * step &&
        absValue <= 0.25 * prevNewtonAbs
      )
        return next;
      // Otherwise probe across `resolution` in the bracketed direction to certify
      // the root lies within `resolution`, retaining `next` once certified.
      const candidate: number = below ? at + resolution : at - resolution;
      if (candidate > low && candidate < high) {
        probe = { target: next, below };
        prevNewtonAbs = null;
        step = resolution;
        at = candidate;
      } else {
        prevNewtonAbs = null;
        step = (high - low) / 2;
        at = low + step;
      }
    } else if (inside && 2 * moved <= step) {
      prevNewtonAbs = absValue;
      step = moved;
      at = next;
    } else {
      prevNewtonAbs = null;
      step = (high - low) / 2;
      at = low + step;
    }
  }
  return at;
}
