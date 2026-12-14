import type { IComposed } from "./IComposed";
import { RATIO } from "./RATIO";

/*
 * The line's joint after forty golden-section steps of its span.
 */
export function searched(
  [low, high]: [number, number],
  at: (value: number) => IComposed,
): IComposed {
  let lo: number = low;
  let hi: number = high;
  let c: number = hi - RATIO * (hi - lo);
  let d: number = lo + RATIO * (hi - lo);
  let fc: number = at(c).error;
  let fd: number = at(d).error;
  for (let i: number = 0; i < 40; i++) {
    if (fc <= fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - RATIO * (hi - lo);
      fc = at(c).error;
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + RATIO * (hi - lo);
      fd = at(d).error;
    }
  }
  return at((lo + hi) / 2);
}
