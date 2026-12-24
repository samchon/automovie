import type { ICubicBounds } from "./ICubicBounds";
import type { IFault } from "./IFault";
import type { IJointStretch } from "./IJointStretch";
import { cubicFaults } from "./cubicFaults";

/**
 * Find where a locked coordinate moves while the one that frees it lies outside its
 * bounds.
 *
 * One that stands still is never at fault.
 *
 * @param stretch The locked coordinate and then the one that frees it.
 * @param bounds Values of the second at which the first may move.
 */
export function latchFaults(
  { start, seconds, curves: [locked, by] }: IJointStretch,
  bounds: ICubicBounds,
): IFault[] {
  return locked!.subarray(1).every((one: number): boolean => one === 0)
    ? []
    : cubicFaults(by!, start, seconds, bounds);
}
