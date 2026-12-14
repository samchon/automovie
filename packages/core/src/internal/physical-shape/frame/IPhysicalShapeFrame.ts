import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A shape's world frame. */
export interface IPhysicalShapeFrame {
  /** World centre, in metres. */
  centre: IAutoMovieVector3;
  /** World rotation. */
  rotation: IAutoMovieQuaternion;
}
