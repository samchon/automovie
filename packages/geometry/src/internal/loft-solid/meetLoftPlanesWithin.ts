import { solveLoftPlanes } from "./solveLoftPlanes";
import { sumLoftPlanes } from "./sumLoftPlanes";

/**
 * Step from a point to where planes meet, within bounds of the step along each axis.
 *
 * Where they meet outside, the axis that leaves its bounds farthest is held on them
 * and the others are solved again, so the step follows the line of two planes to the
 * bound. That takes three solves more at most, all from the same sums over the planes.
 */
export function meetLoftPlanesWithin(
  planes: Iterable<readonly number[]>, from: readonly number[], spring: number, low: readonly number[], high: readonly number[],
): number[] {
  const held: (number | null)[] = [null, null, null];
  const sums = sumLoftPlanes(planes, from, spring);
  for (;;) {
    const step: number[] = solveLoftPlanes(sums, held);
    let out: number = -1;
    let farthest: number = 0;
    for (let a: number = 0; a < 3; ++a) {
      const beyond: number = Math.max(low[a]! - step[a]!, step[a]! - high[a]!);
      if (held[a] === null && beyond > farthest) [out, farthest] = [a, beyond];
    }
    if (out < 0) return step;
    held[out] = step[out]! < low[out]! ? low[out]! : high[out]!;
  }
}
