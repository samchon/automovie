import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/** Two shapes come nearer than their margin. */
export interface IMotionClearanceRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "clearance";

  /** The two shapes, as their owners name them. */
  readonly pair: readonly [moving: string, obstacle: string];

  /** The signed distance between them, metres; negative inside. */
  readonly distance: number;

  /** The distance they must keep, metres. */
  readonly margin: number;
}
