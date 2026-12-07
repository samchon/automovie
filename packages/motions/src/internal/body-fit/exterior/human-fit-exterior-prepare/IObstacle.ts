import type {
  IAutoMovieRigidTransform,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
} from "@automovie/interface";
import type { AutoMovieEnginePhysicsGjkTypes } from "@automovie/engine";

/**
 * A fixed scene shape and the geometry shared by the fit's trial poses.
 */
export interface IObstacle {
  /**
   * Stable ordinal of the shape in the supplied scene.
   */
  index: number;

  /**
   * The owning subject in the scene.
   */
  subject: string;

  /**
   * The material part of that subject.
   */
  part: string;

  /**
   * The world frame and its shape.
   */
  pose: IAutoMovieRigidTransform;

  /**
   * The actual physical shape in that frame.
   */
  shape: IAutoMoviePhysicalShape;

  /**
   * World axis bounds for conservative influence filtering.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  /**
   * The fixed world core and radius used for GJK.
   */
  solid: AutoMovieEnginePhysicsGjkTypes.ISolid;
}
