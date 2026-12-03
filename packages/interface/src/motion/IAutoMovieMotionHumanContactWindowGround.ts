import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";

/** Stationary ground, such as a floor, tread or inclined bearing plane. */
export interface IAutoMovieMotionHumanContactWindowGround {
  /** Support discriminant. */
  kind: "ground";
  /** The horizontal surface's world height in metres when no frame is given. */
  height?: number;

  /**
   * The fixed bearing plane in world metres. Its unit rotation takes local
   * +Y to the outward upward normal. Its origin is on the plane. This frame
   * also carries any contact material points or patch. It takes precedence
   * over the horizontal height, which otherwise defaults to zero.
   */
  frame?: IAutoMovieRigidTransform;
}
