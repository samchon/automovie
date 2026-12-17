import type { IMotionMargin } from "./IMotionMargin";
import type { IMotionSpan } from "./IMotionSpan";

/** A margin with the spans proven so far. */
export interface IMotionMarginProof<State> {
  /** The margin's place in the caller's list. */
  index: number;

  margin: IMotionMargin<State>;

  /** Its greatest rate over the whole span. */
  peak: number;

  /** Ordered, disjoint spans in which it needs no further read. */
  proven: readonly IMotionSpan[];
}
