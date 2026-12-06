import type { IPosedBody } from "../../body-momentum/IPosedBody";

/**
 * Parallel owned arrays of increasing seconds and sampled poses.
 */
export interface IKnots {
  times: number[];
  knots: IPosedBody[];
}
