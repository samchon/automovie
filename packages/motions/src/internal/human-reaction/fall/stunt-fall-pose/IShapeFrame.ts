import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A collider's physical shape in its resolved body's frame.
 */
export interface IShapeFrame {
  /**
   * The source shape in its own coordinate system.
   */
  shape: IAutoMoviePhysicalShape;

  /**
   * The collider's resolved centre, metres.
   */
  centre: IAutoMovieVector3;

  /**
   * Rotation from the resolved body's frame to the shape's local axes.
   */
  inverse: IAutoMovieQuaternion;
}
