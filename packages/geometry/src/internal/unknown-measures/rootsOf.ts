import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";


/** Even stretches that are searched for a change of sign: two roots of one turn part by more. */
const STRETCHES: number = 16;

/** Metres or radians that a sum of coordinates of about 1 m can miss by rounding. */
const ROUNDING: number = 8 * Number.EPSILON;

/**
 * Every root of one row over 0 to 1 at which its sign changes, the nearest to the start
 * first. A row that jumps over 0 has none there.
 */
export function rootsOf(
  read: (at: number) => number | null,
  start: number,
): readonly number[] {
  const stations: number[] = [
    ...new Set([start, ...Array.from({ length: STRETCHES + 1 }, (_, k) => k / STRETCHES)]),
  ].sort((a, b) => a - b);
  const values: (number | null)[] = stations.map(read);
  const roots: number[] = [];
  for (const [k, at] of stations.entries()) {
    const value = values[k]!;
    if (value === 0) roots.push(at);
    const after = values[k + 1];
    if (value === null || after === null || after === undefined || value * after >= 0) continue;
    const root = refine(at, value, stations[k + 1]!, after);
    if (root !== null) roots.push(root);
  }
  return roots.sort((a, b) => Math.abs(a - start) - Math.abs(b - start));

  /**
   * Close in on a change of sign by false position. The end that stays counts half (the
   * Illinois rule), and each third step halves the stretch.
   *
   * @reference Dowell and Jarratt, A modified regula falsi method for computing the root of an equation
   */
  function refine(
    low: number, lowValue: number, high: number, highValue: number,
  ): number | null {
    let [a, b, fa, fb]: [number, number, number, number] = [low, high, lowValue, highValue];
    let best: { at: number; value: number } = Math.abs(fa) < Math.abs(fb)
      ? { at: a, value: fa }
      : { at: b, value: fb };
    let side: number = 0;
    for (let n: number = 1; n <= 120 && Math.abs(best.value) > ROUNDING; ++n) {
      const middle: number = (a + b) / 2;
      const straight: number = (a * fb - b * fa) / (fb - fa);
      const at: number = n % 3 && straight > a && straight < b
        ? straight
        : middle;
      if (at <= a || at >= b) break;
      const value = read(at);
      if (value === null) return null;
      if (Math.abs(value) < Math.abs(best.value)) best = { at, value };
      if (value < 0 === fa < 0) {
        [a, fa] = [at, value];
        if (side === 1) fb /= 2;
        side = 1;
      } else {
        [b, fb] = [at, value];
        if (side === -1) fa /= 2;
        side = -1;
      }
    }
    return Math.abs(best.value) <= PLACEMENT_ACCURACY ? best.at : null;
  }
}
