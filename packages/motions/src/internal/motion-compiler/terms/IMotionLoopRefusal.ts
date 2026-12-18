import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/**
 * Terms read each other in a loop, as Drake's
 * `DiagramBuilder::ThrowIfAlgebraicLoopsExist` reports it.
 */
export interface IMotionLoopRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "loop";

  /** The addresses along the loop, each reading the next and the last the first. */
  readonly loop: readonly string[];
}
