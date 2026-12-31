/** No single velocity of the place of touch belongs to a motion. */
export interface ISurfaceGapDriftUndecided {
  /** The variant. */
  readonly type: "undecided";
  /**
   * `ridge` where a smooth piece of a surface ends at the place, or two borders lie on each other, so
   * that the velocity differs from one side to the other. `several` where a gap in another direction is as
   * short. `normal` where the direction or the place is not known closely enough.
   */
  readonly reason: "ridge" | "several" | "normal";
}
