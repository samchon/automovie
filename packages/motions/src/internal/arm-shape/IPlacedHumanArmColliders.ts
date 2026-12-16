import {
  AutoMovieCorePhysics,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An arm's collider shapes at one placement and the readers of their
 * convex solids. Each reader binds the shape's fixed local geometry before
 * the arm is placed.
 */
export interface IPlacedHumanArmColliders {
  /**
   * The shapes, in the frame's collider order.
   */
  shapes: readonly IAutoMovieMotionHumanArmGeometry.IShape[];
  /**
   * The reader of a shape's convex solid at this placement.
   */
  solid: (index: number) => AutoMovieCorePhysicsGjkTypes.ISolid;
  /** World-axis bounds of the indexed shape at this pose. */
  bounds: (index: number) => IAutoMoviePhysicalShapeBounds.IResult;
  /** Signed lower bound from the hull's own oriented box. */
  boxDistance: (index: number) => (point: IAutoMovieVector3) => number;
  distance: (index: number) => AutoMovieCorePhysics.SegmentDistance;
}
