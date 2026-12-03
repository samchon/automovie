import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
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

  /*
   * A shape's world frame: its parent pose composed with its own transform, the
   * rotation product kept as it is.
   */
  export function preparePhysicalShapeFrame(
    shape: Pick<IAutoMoviePhysicalShape, "transform">,
  ): (pose: IAutoMovieRigidTransform) => physicalShapeFrame.IFrame {
    const own: IAutoMovieRigidTransform = shape.transform;
    return (pose) => ({
      centre: AutoMovieEngineVector3.add(
        pose.position,
        AutoMovieEngineQuaternion.rotateVector(pose.rotation, own.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(pose.rotation, own.rotation),
    });
  }
}
