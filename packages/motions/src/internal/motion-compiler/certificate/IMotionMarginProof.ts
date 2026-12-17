import type { IMotionMargin } from "./IMotionMargin";
import type { IMotionSpan } from "./IMotionSpan";
import type { MotionMarginProver } from "./MotionMarginProver";

/** A margin with the spans proven so far. */
export interface IMotionMarginProof<State> {
  /** The margin's place in the caller's list. */
  index: number;

  margin: IMotionMargin<State>;

  /** What one read of it proves. */
  prove: MotionMarginProver<State>;

  /** Ordered, disjoint spans in which it needs no further read. */
  proven: readonly IMotionSpan[];
}
