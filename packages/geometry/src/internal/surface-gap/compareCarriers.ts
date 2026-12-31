import type { ISurfaceCarrier } from "./ISurfaceCarrier";
import { doubtOfCarriers } from "./doubtOfCarriers";
import { spanBelow } from "./spanBelow";
import { squareOfCarrier } from "./squareOfCarrier";

/**
 * Find between which shares one feature can be as near to the straight way as another, or is nearer in spite of all rounding.
 *
 * @param isSure Which of the two is asked.
 */
export function compareCarriers(
  one: ISurfaceCarrier,
  other: ISurfaceCarrier,
  from: number,
  to: number,
  isSure: boolean,
): readonly [number, number] | null {
  const [low, high] = [Math.max(from, one.from), Math.min(to, one.to)];
  if (low > high) return null;
  const [a, b] = [squareOfCarrier(one), squareOfCarrier(other)];
  const near: number = doubtOfCarriers(one, other);
  return spanBelow(a[0] - b[0], a[1] - b[1], a[2] - b[2] + (isSure ? near : -near), low, high);
}
