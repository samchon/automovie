import { PLACEMENT_ACCURACY } from "../built-environment-limits/PLACEMENT_ACCURACY";

/** Even stretches that are searched for a change of sign: two roots of one turn part by more. */
const STRETCHES: number = 16;

/** Metres or radians that a sum of coordinates of about 1 m can miss by rounding. */
const ROUNDING: number = 8 * Number.EPSILON;

/** An uneven place between the ends. A row that turns evenly about its middle is off its chord there. */
const ASIDE: number = 5 / STRETCHES;

/**
 * Every root of one row over 0 to 1 at which its sign changes, the nearest to the start
 * first. A row that jumps over 0 has none there.
 *
 * Most rows change evenly with a length. Such a row is read at its ends, at two places
 * between them and at its root, and is not searched.
 *
 * @param own The row at the start.
 */
export function rootsOf(
  read: (at: number) => number | null,
  start: number,
  own: number,
  tolerance: number = PLACEMENT_ACCURACY * 1e-4,
): readonly number[] {
  const stop: number = Math.max(ROUNDING, tolerance);
  const known: Map<number, number | null> = new Map([[start, own]]);
  const valueAt = (at: number): number | null => {
    const kept: number | null | undefined = known.get(at);
    if (kept !== undefined) return kept;
    const value: number | null = read(at);
    known.set(at, value);
    return value;
  };
  const [first, last]: [number | null, number | null] = [
    valueAt(0),
    valueAt(1),
  ];
  if (first !== null && last !== null && first !== last) {
    const slack: number = ROUNDING * (1 + Math.abs(first) + Math.abs(last));
    const isStraight: boolean = [start, ASIDE].every((at) => {
      const value: number | null = valueAt(at);
      return value !== null && Math.abs(value - first - at * (last - first)) <= slack;
    });
    if (isStraight) {
      if (first * last > 0) return [];
      const at: number = first / (first - last);
      const value: number | null = valueAt(at);
      if (value !== null && Math.abs(value) <= slack) return [at];
    }
  }
  const stations: number[] = [
    ...new Set([start, ...Array.from({ length: STRETCHES + 1 }, (_, k) => k / STRETCHES)]),
  ].sort((a, b) => a - b);
  const values: (number | null)[] = stations.map(valueAt);
  const roots: number[] = [];
  for (const [k, at] of stations.entries()) {
    const value = values[k]!;
    if (value === 0) roots.push(at);
    const after = values[k + 1];
    if (
      value === null ||
      after === null ||
      after === undefined ||
      value * after >= 0
    )
      continue;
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
    let [a, b, fa, fb]: [number, number, number, number] = [
      low,
      high,
      lowValue,
      highValue,
    ];
    let best: { at: number; value: number } = Math.abs(fa) < Math.abs(fb)
      ? { at: a, value: fa }
      : { at: b, value: fb };
    let side: number = 0;
    for (let n: number = 1; n <= 120 && Math.abs(best.value) > stop; ++n) {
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
