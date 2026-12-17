/** A conditional read requires the named predecessor to succeed or produce a hit. */
export interface IMotionGuard {
  readonly type: "accepted" | "impact";
  /** @minimum 0 */
  readonly slot: number;
}
