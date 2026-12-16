/**
 * One scalar-indexed projection of one bound producer. The owner must include
 * every dependency in its binding. Any changing input, visible effect or
 * unproved dependency requires a live read. Owned results remain private and
 * immutable. Snapshot readers may borrow scratch space or expose mutable data.
 */
export type IMotionDemandOperation<Value> =
  | { readonly type: "live" | "owned"; readonly read: (at: number) => Value }
  | {
      readonly type: "snapshot";
      readonly read: (at: number) => Value;
      readonly copy: (value: Value) => Value;
    };
