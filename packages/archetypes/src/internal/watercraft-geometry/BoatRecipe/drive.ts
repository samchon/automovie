import { RATES } from "./RATES";
import { RHYTHM } from "./RHYTHM";

/**
 * The drive's share of the stroke cycle at a stroke rate: Kleshnev's rhythm,
 * 0.84 r + 25.1 percent, the rate held inside the measured range.
 *
 * @param strokes The stroke rate, strokes a minute.
 * @returns The share, 0 to 1.
 */
export function drive(strokes: number): number {
  const r: number = Math.min(Math.max(strokes, RATES[0]), RATES[1]);
  return RHYTHM.slope * r + RHYTHM.intercept;
}
