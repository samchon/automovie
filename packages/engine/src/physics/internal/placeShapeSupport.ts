import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Place a convex collider once for its support readings. Godot's MinkowskiDiff
 * fixes both transforms before reading GJK/EPA support. Jolt's
 * GetSupportFunction likewise binds one collider.
 */
export function placeShapeSupport(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): IPlacedShapeSupport {
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    pose.rotation,
    shape.transform.rotation,
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    pose.position,
    AutoMovieEngineQuaternion.rotateVector(
      pose.rotation,
      shape.transform.position,
    ),
  );
  return {
    rotation,
    centre,
    inverse: AutoMovieEngineQuaternion.inverse(rotation),
  };
}

/*
 * A convex collider placed in the world, read by any number of directions.
 */
export interface IPlacedShapeSupport {
  rotation: IAutoMovieQuaternion;
  centre: IAutoMovieVector3;
  inverse: IAutoMovieQuaternion;
}
