import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanGroupShapeQuery } from "./IHumanGroupShapeQuery";

/** A member's collider shape placed at a displayed second. */
export interface IHumanGroupShape {
  /** Bone the collider rides. */
  bone: AutoMovieHumanoidBone;

  /** World pose of the collider. */
  pose: IAutoMovieRigidTransform;

  /** The shape's shared query. */
  query: IHumanGroupShapeQuery;

  /** World bounds at `pose`. */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
}
