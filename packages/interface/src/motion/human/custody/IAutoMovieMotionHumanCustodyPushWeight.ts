import type { IAutoMovieMotionHumanQuantity } from "../authoring/IAutoMovieMotionHumanQuantity";

/** A resistance from what the carrier weighs and rolls or slides on. */
export interface IAutoMovieMotionHumanCustodyPushWeight {
  /** The variant's tag. */
  type: "weight";

  /**
   * The load on the carrier beyond its own mass: kilograms, or a share of the
   * pushing body's mass.
   */
  load: number | { share: number };

  /** The rolling or sliding resistance coefficient, 0 or more. */
  coefficient: number | IAutoMovieMotionHumanQuantity;
}
