import type { IPosedBody } from "../body-momentum/IPosedBody";

/**
 * A posed shape at one representable second.
 */
export interface IAirborneShapeKnot {
  readonly time: number;
  readonly pose: IPosedBody;
}
