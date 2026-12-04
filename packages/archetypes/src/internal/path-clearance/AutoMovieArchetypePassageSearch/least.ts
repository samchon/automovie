import type { IPair } from "./IPair";
import type { IMinimum } from "./IMinimum";
import { GOLDEN } from "./GOLDEN";
import { REFINE } from "./REFINE";

/**
 * The least clearance in a bracket by golden-section search, or the sampled one
 * when no inner reading is lower.
 */
export function least(
  pair: IPair,
  low: number,
  high: number,
  sampled: IMinimum,
): IMinimum {
  let a: number = low;
  let b: number = high;
  let c: number = b - GOLDEN * (b - a);
  let d: number = a + GOLDEN * (b - a);
  let fc: number = pair.at(c);
  let fd: number = pair.at(d);
  for (let step: number = 0; step < REFINE; ++step)
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - GOLDEN * (b - a);
      fc = pair.at(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + GOLDEN * (b - a);
      fd = pair.at(d);
    }
  const best: IMinimum =
    fc < fd ? { seconds: c, clearance: fc } : { seconds: d, clearance: fd };
  return best.clearance < sampled.clearance ? best : sampled;
}
