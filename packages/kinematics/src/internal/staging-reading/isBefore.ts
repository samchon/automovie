import type { IReadingOrder } from "./IReadingOrder";
import { orderDistance } from "./orderDistance";

/**
 * Whether one moment is not after another one.
 *
 * @returns `null` when the text leaves it open. A moment that was not found leaves nothing
 *   open here, because it is a fault where it is read.
 */
export function isBefore(
  order: IReadingOrder,
  first: number,
  second: number,
): boolean | null {
  if (
    first < 0 ||
    second < 0 ||
    first === second ||
    orderDistance(order, first, second) >= 0
  )
    return true;
  return orderDistance(order, second, first) > 0 ? false : null;
}
