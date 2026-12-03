import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { physicalShapeFrame } from "./physicalShapeFrame";

/*
 * Prepare the placing of a convex collider for its support readings. Godot's
 * MinkowskiDiff fixes both transforms before reading GJK/EPA support. Jolt's
 * GetSupportFunction likewise binds one collider.
 */
export function preparePlaceShapeSupport(
  shape: Pick<IAutoMoviePhysicalShape, "transform">,
): (pose: IAutoMovieRigidTransform) => preparePlaceShapeSupport.IPlacedShapeSupport {
  const own: IAutoMovieRigidTransform = shape.transform;
  return (pose) => {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      pose.rotation,
      own.rotation,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(pose.rotation, own.position),
    );
    return preparePlaceShapeSupport.fromFrame(rotation, centre);
  };
}

export namespace preparePlaceShapeSupport {
  /*
   * A convex collider placed in the world, read by any number of directions.
   */
  export interface IPlacedShapeSupport extends physicalShapeFrame.IFrame {
    inverse: IAutoMovieQuaternion;
  }

  /* Bind support directions to a shape frame already composed for this pose. */
  export function fromFrame(
    rotation: IAutoMovieQuaternion,
    centre: IAutoMovieVector3,
  ): IPlacedShapeSupport {
    return {
      rotation,
      centre,
      inverse: AutoMovieEngineQuaternion.inverse(rotation),
    };
  }
}
