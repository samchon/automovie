import type { IMotionDemandOperation } from "./IMotionDemandOperation";
import type { IMotionDemandProjection } from "./IMotionDemandProjection";

/** One synchronous admission, including nested consumers of the same producer. */
export interface IMotionDemand {
  readonly sample: <Value>(
    operation: IMotionDemandOperation<Value>,
  ) => IMotionDemandProjection<Value>;
  /** Discard all retained projections. Escaped readers continue uncached. */
  readonly close: () => void;
}
