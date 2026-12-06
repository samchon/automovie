import type { IQuadrupedPoleSwingKnot } from "./IQuadrupedPoleSwingKnot";

/**
 * A swing knot placed on one swing's film clock.
 */
export interface IQuadrupedPoleSwingProbe extends IQuadrupedPoleSwingKnot {
  /** The film second of the knot. */
  time: number;
}
