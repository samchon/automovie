import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IEasedStep } from "./IEasedStep";
import { easedProduct } from "./easedProduct";

/**
 * The share at which a step has a product.
 *
 * The product falls from the first bend to the end, so one share has it.
 *
 * @param product 0 to 3. At 3 the first bend is the answer, the last share that has
 *   it.
 */
export function easedShare(step: IEasedStep, product: number): number {
  if (product === 0) return 1;
  return AutoMovieGeometryMath.bracketedBisection(
    (share: number): boolean => easedProduct(step, share) >= product,
    step.bends[0],
    1,
    SHARE_TOLERANCE,
    "lower",
  );
}

/** Width to which a share is located, a few steps of a double below 1. */
const SHARE_TOLERANCE = 1e-15;
