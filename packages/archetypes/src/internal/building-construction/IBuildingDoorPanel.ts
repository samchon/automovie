import type { IAutoMovieTravelMotionRevolute } from "@automovie/interface";

/**
 * The leaf's panel rectangle, hinge and the travel its `open` state gives.
 */
export interface IBuildingDoorPanel {
  /**
   * Leaf width along the leaf frame's +X and height along its +Y, metres.
   */
  readonly width: number;
  readonly height: number;

  /**
   * The hinge in the leaf frame, travelling from rest to the hinge's travel.
   */
  readonly motion: IAutoMovieTravelMotionRevolute;

  /**
   * Radians the `open` state turns: the authored swing, else the travel.
   */
  readonly open: number;
}
