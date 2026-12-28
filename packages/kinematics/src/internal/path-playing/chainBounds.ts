import type { Bounds } from "./Bounds";

/**
 * Greatest sizes of a function of a function and of its derivatives, by the rule of Faà di
 * Bruno.
 *
 * @param outer Sizes over all values that the inner function takes.
 * @param inner Sizes over the seconds. Its own size does not count.
 */
export function chainBounds(
  [f0, f1, f2, f3, f4]: Bounds,
  [, g1, g2, g3, g4]: Bounds,
): Bounds {
  return [
    f0,
    f1 * g1,
    f2 * g1 * g1 + f1 * g2,
    f3 * g1 * g1 * g1 + 3 * f2 * g1 * g2 + f1 * g3,
    f4 * g1 * g1 * g1 * g1 + 6 * (f3 * g1 * g1 * g2) + 3 * (f2 * g2 * g2) + 4 * (f2 * g1 * g3) + f1 * g4,
  ];
}
