import type { AutoMovieCorePhysics } from "@automovie/core";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A collider shape with its bounds reader and its contact query once needed. */
export interface IHumanGroupShapeQuery {
  /** The collider shape. */
  shape: IAutoMoviePhysicalShape;

  /** Read the shape's world bounds at a pose. */
  bounds: (
    pose: IAutoMovieRigidTransform,
  ) => IAutoMoviePhysicalShapeBounds.IResult;

  /** The shape's contact query, prepared on the first narrow read. */
  prepared?: ReturnType<typeof AutoMovieCorePhysics.prepareShapeContact>;
}
