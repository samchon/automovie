import type { IFloatInterval } from "./IFloatInterval";
import { down } from "./down";
import { up } from "./up";

/**
 * Round every coefficient, multiplication and addition outward.
 */
export function blendBounds(
  a: IFloatInterval,
  b: IFloatInterval,
  at: number,
): IFloatInterval {
  if (at === 0) return a;
  if (at === 1) return b;
  const lo: number = Math.max(0, down(1 - at));
  const hi: number = Math.min(1, up(1 - at));
  const lowA: number = down(a.low * (a.low < 0 ? hi : lo));
  const highA: number = up(a.high * (a.high < 0 ? lo : hi));
  return {
    low: down(lowA + down(b.low * at)),
    high: up(highA + up(b.high * at)),
  };
}
