import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IEasedStep } from "./IEasedStep";
import { ROOT_CLOSENESS } from "./ROOT_CLOSENESS";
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
    ROOT_CLOSENESS,
    "lower",
  );
}
