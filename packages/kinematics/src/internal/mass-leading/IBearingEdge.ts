import type { ILoadEdge } from "./ILoadEdge";

/** A relation on which the other end stands. */
export interface IBearingEdge extends ILoadEdge {
  readonly bearer: 0 | 1;
}
