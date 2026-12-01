import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineRigidTransform } from "../../math/AutoMovieEngineRigidTransform";

/*
 * A shape's world frame: its parent pose composed with its own transform, the
 * rotation product kept as it is.
 */
export function physicalShapeFrame(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): physicalShapeFrame.IFrame {
  return {
    centre: AutoMovieEngineRigidTransform.point(pose, shape.transform.position),
    rotation: AutoMovieEngineQuaternion.multiply(
      pose.rotation,
      shape.transform.rotation,
    ),
  };
}
export namespace physicalShapeFrame {
  /*
   * A shape's world frame.
   */
  export interface IFrame {
    /*
     * The shape's world centre, metres.
     */
    centre: IAutoMovieVector3;
    /*
     * The shape's world rotation.
     */
    rotation: IAutoMovieQuaternion;
  }
}
