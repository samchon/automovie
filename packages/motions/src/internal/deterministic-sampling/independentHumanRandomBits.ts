import { HUMAN_RANDOM_TWO24 } from "./HUMAN_RANDOM_TWO24";
import type { IHumanRandomDrawn } from "./IHumanRandomDrawn";
import type { IHumanRandomSeedsState } from "./IHumanRandomSeedsState";
import { drawHumanRandomBelow } from "./drawHumanRandomBelow";

/**
 * Libc++'s `__independent_bits_engine` over the engine (its range 2^24) for a
 * 32-bit result of `w` bits: `n` draws of `w0` bits each (the last `n - n0`
 * of `w0 + 1`), each draw rejected above the largest multiple of its width.
 */
export function independentHumanRandomBits(
  state: IHumanRandomSeedsState,
  w: number,
): IHumanRandomDrawn {
  const rRange: number = HUMAN_RANDOM_TWO24;
  const m: number = 24;
  const wdt: number = 32;
  let n: number = Math.floor(w / m) + (w % m !== 0 ? 1 : 0);
  let w0: number = Math.floor(w / n);
  let y0: number = w0 < wdt ? Math.floor(rRange / 2 ** w0) * 2 ** w0 : 0;
  if (rRange - y0 > Math.floor(y0 / n)) {
    ++n;
    w0 = Math.floor(w / n);
    y0 = w0 < wdt ? Math.floor(rRange / 2 ** w0) * 2 ** w0 : 0;
  }
  const n0: number = n - (w % n);
  const y1: number =
    w0 < wdt - 1 ? Math.floor(rRange / 2 ** (w0 + 1)) * 2 ** (w0 + 1) : 0;
  const mask0: number = w0 > 0 ? 2 ** w0 - 1 : 0;
  const mask1: number = 2 ** (w0 + 1) - 1;
  let at: IHumanRandomSeedsState = state;
  let sp: number = 0;
  for (let k: number = 0; k < n0; ++k) {
    const u: IHumanRandomDrawn = drawHumanRandomBelow(at, y0);
    at = u.state;
    sp = sp * 2 ** w0 + (u.value & mask0);
  }
  for (let k: number = n0; k < n; ++k) {
    const u: IHumanRandomDrawn = drawHumanRandomBelow(at, y1);
    at = u.state;
    sp = sp * 2 ** (w0 + 1) + (u.value & mask1);
  }
  return { value: sp % 2 ** 32, state: at };
}
