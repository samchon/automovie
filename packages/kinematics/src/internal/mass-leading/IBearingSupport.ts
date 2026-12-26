import type { IBearingEdge } from "./IBearingEdge";

/** A contact able to transmit weight to a nearer layer. */
export interface IBearingSupport extends IBearingEdge {
  readonly lean: number;
}
