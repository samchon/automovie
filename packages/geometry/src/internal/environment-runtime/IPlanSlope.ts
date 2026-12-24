/** A height that changes evenly over a plan: `x * p.x + z * p.z + at`, metres. */
export interface IPlanSlope {
  /** Climb for each metre along +X. */
  readonly x: number;

  /** Climb for each metre along +Z. */
  readonly z: number;

  /** Height over the origin of the plan, metres. */
  readonly at: number;
}
