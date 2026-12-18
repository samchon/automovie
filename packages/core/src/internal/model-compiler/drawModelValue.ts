import { createRandom } from "../counter-random/createRandom";
import { deriveSeed } from "../counter-random/deriveSeed";
import type { IModelRange } from "./IModelRange";

/**
 * One value of a range: the midpoint without a seed, otherwise the share the
 * dimension's own random stream gives. A whole range counts its values and
 * takes one of them.
 */
export function drawModelValue(
  root: string | null,
  name: string,
  range: IModelRange,
): number {
  const { lower, upper } = range;
  const share: number | null =
    root === null ? null : createRandom(deriveSeed(root, name)).float(0);
  if (range.whole) {
    const count: number = upper - lower + 1;
    return share === null
      ? Math.floor((lower + upper) / 2)
      : lower + Math.min(Math.floor(count * share), count - 1);
  }
  if (share === null) {
    const sum: number = lower + upper;
    return Math.abs(sum) === Infinity ? lower / 2 + upper / 2 : sum / 2;
  }
  // The weighted ends stay finite where the width overflows.
  const width: number = upper - lower;
  return Math.abs(width) === Infinity
    ? lower * (1 - share) + upper * share
    : lower + width * share;
}
