import type { rollatorWalk } from "./rollatorWalk";

/**
 * How a walk behind a rollator goes. No source gives these numbers; they are authored choices.
 *
 * @todo Waits for a drive of a joint that ends where the joint does. Then `squeeze` is a share of
 *   the travel of the lever, and not the degrees that suit one product.
 */
export const ROLLATOR_WALK_STYLE: rollatorWalk.IStyle = {
  weight: 0.1,
  rolling: 0.02,
  squeeze: 8,
};
