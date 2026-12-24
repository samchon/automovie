/**
 * Find the gain in dB that brings a limited mix to its loudness.
 *
 * `measure` returns how much loudness a gain still misses. The step from
 * `start` doubles until the miss changes its sign, but never passes `highest`.
 * Then a secant search closes the bracket and takes the middle whenever two
 * steps did not halve it, so that the search always ends: Brent, "Algorithms
 * for Minimization without Derivatives", 1973, chapter 4.
 *
 * @returns The gain with the smallest miss of all that were measured.
 */
export function searchMasterGain(
  measure: (gainDb: number) => number,
  start: number,
  highest: number,
): number {
  let best: IPoint = { gain: start, miss: measure(start) };
  let near: IPoint = best;
  let far: IPoint = best;
  let step: number = best.miss;
  while (Math.sign(near.miss) === Math.sign(far.miss)) {
    if (reached()) return best.gain;
    const gain: number = Math.min(near.gain + step, highest);
    if (step > 0 && gain <= near.gain) return best.gain;
    far = near;
    near = attempt(gain);
    step *= 2;
  }
  let [before, last]: [number, number] = [Infinity, Infinity];
  for (;;) {
    const width: number = Math.abs(near.gain - far.gain);
    if (reached() || width <= FINEST_STEP_DB) return best.gain;
    const secant: number =
      near.gain + near.miss * (far.gain - near.gain) / (near.miss - far.miss);
    const inside: boolean =
      Math.abs(secant - near.gain) < width &&
        Math.abs(secant - far.gain) < width;
    const next: IPoint = attempt(
      inside && width <= before / 2 ? secant : (near.gain + far.gain) / 2,
    );
    if (Math.sign(next.miss) === Math.sign(near.miss)) near = next;
    else far = next;
    before = last;
    last = width;
  }

  function attempt(gain: number): IPoint {
    const point: IPoint = { gain, miss: measure(gain) };
    if (Math.abs(point.miss) < Math.abs(best.miss)) best = point;
    return point;
  }

  function reached(): boolean {
    return Math.abs(best.miss) <= PRECISION_LU;
  }
}
/** A tenth of the finest step that a loudness meter shows, in LU. */
const PRECISION_LU: number = 0.01;

/** A gain step that no loudness meter can tell, in dB. */
const FINEST_STEP_DB: number = 0.001;

interface IPoint {
  readonly gain: number;
  readonly miss: number;
}
