import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/** The target lies outside the limb's reach. */
export interface IMotionReachRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "reach";

  /** Metres between the target and the nearest point the limb reaches. */
  readonly missing: number;
}
