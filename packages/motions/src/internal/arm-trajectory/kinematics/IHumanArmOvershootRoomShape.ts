import type { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { IHumanShapeFramingFramed } from "../../pose-clearance/IHumanShapeFramingFramed";

/**
 * One shape with the posed frame of its segment.
 */
export interface IHumanArmOvershootRoomShape {
  /**
   * The segment's posed frame.
   */
  pose: IAutoMovieMotionHumanColliders.IPlaced["pose"];

  /**
   * The shape.
   */
  shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number];

  /**
   * Whether the wrist has no goal on the shape, so its own depth excuses
   * nothing.
   */
  free: boolean;

  /**
   * Whether the goal lays the hand on the shape, so the wrist's shortfall
   * from its room excuses that much.
   */
  rest: boolean;

  /**
   * Its bounding sphere and hull frame (`prepareHumanShapeFraming`).
   */
  framed: IHumanShapeFramingFramed;

  /** The shape's segment distance in the same posed frame. */
  distance: AutoMovieEnginePhysics.SegmentDistance;
}
