import type { IMotionAddress } from "../IMotionAddress";
import type { IMotionBoundResources } from "../resources/IMotionBoundResources";

/** A reached result. The execution address includes its actual consumer. */
export interface IMotionExecution {
  readonly execution: IMotionAddress;
  /**
   * Local result slot in this declaration.
   *
   * @minimum 0
   */
  readonly slot: number;
  /** Immutable result generation within this binding. */
  readonly generation: number;
  /** Only observations already available at this decision. */
  readonly resources?: IMotionBoundResources;
  /** Start and end in film seconds when bound. Both may be the same instant. */
  readonly interval?: readonly [number, number];
  /** Which limit at a discontinuity the consumer requested. */
  readonly side?: "before" | "both" | "after";
}
