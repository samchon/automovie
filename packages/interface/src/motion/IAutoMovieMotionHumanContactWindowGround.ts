/** A stationary horizontal surface, such as the floor or a stair tread. */
export interface IAutoMovieMotionHumanContactWindowGround {
  /** Support discriminant. */
  kind: "ground";
  /** The surface's world height in metres. Defaults to the world floor. */
  height?: number;
}
