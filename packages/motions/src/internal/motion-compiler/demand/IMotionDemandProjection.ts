/** A channel in one admission. A sibling may already have produced it. */
export interface IMotionDemandProjection<Value> {
  readonly read: (at: number) => Value;
  /** Offer an exact result of this same projection at the same argument. */
  readonly offer: (at: number, value: Value) => void;
}
