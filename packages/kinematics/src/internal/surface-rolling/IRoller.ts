import type { IAutoMovieTolerance } from "@automovie/interface";

import type { IRollingPair } from "./IRollingPair";

/** A relation in which a round side rolls over a flat one, with what of its rig can turn it. */
export interface IRoller {
  /** Number of the relation. */
  readonly statement: number;

  /** Limits of this relation, with absent members taken from the staging. */
  readonly tolerance: IAutoMovieTolerance;

  /** Both sides. */
  readonly pair: IRollingPair;

  /** Whether the relation holds `x` and `z`. A direction that it leaves open may slip. */
  readonly held: readonly [x: boolean, z: boolean];

  /** The coordinate that turns the round side about the axis of its site, or -1. */
  readonly spin: number;

  /** The coordinate that turns that axis about the normal, or -1. */
  readonly steer: number;

  /** Metres along the plane from the axis of that coordinate to the touch, at rest. */
  readonly trail: number;

  /** Whether the relation lets the round side turn about the normal. */
  readonly heads: boolean;

  /** Whether the round side rolls with its whole body: no joint lies between them, and the relation leaves every turn open. */
  readonly tumbles: boolean;
}
