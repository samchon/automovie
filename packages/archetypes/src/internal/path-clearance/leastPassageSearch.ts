import type { IPassageSearchMinimum } from "./IPassageSearchMinimum";
import type { IPassageSearchPair } from "./IPassageSearchPair";
import { PASSAGE_SEARCH_GOLDEN } from "./PASSAGE_SEARCH_GOLDEN";
import { PASSAGE_SEARCH_REFINE } from "./PASSAGE_SEARCH_REFINE";

/**
 * The least clearance in a bracket by golden-section search, or the sampled one
 * when no inner reading is lower.
 */
export function leastPassageSearch(
  pair: IPassageSearchPair,
  low: number,
  high: number,
  sampled: IPassageSearchMinimum,
): IPassageSearchMinimum {
  let a: number = low;
  let b: number = high;
  let c: number = b - PASSAGE_SEARCH_GOLDEN * (b - a);
  let d: number = a + PASSAGE_SEARCH_GOLDEN * (b - a);
  let fc: number = pair.at(c);
  let fd: number = pair.at(d);
  for (let step: number = 0; step < PASSAGE_SEARCH_REFINE; ++step)
    if (fc < fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - PASSAGE_SEARCH_GOLDEN * (b - a);
      fc = pair.at(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + PASSAGE_SEARCH_GOLDEN * (b - a);
      fd = pair.at(d);
    }
  const best: IPassageSearchMinimum =
    fc < fd ? { seconds: c, clearance: fc } : { seconds: d, clearance: fd };
  return best.clearance < sampled.clearance ? best : sampled;
}
