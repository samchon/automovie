import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieEngineXpbdBody,
} from "../../physics/AutoMovieEngineXpbdBody";
import { AXES } from "../physical-shape-reads/AXES";
import { dot } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";

export function preparePhysicalJointInertia(
  child: AutoMovieEngineXpbdBody,
  parent?: AutoMovieEngineXpbdBody,
): (frame: IAutoMovieQuaternion) => IAutoMovieVector3 {
  /*
   * Project both bodies' world inverse inertia tensors onto each joint axis,
   * giving relative-rotation inertia.
   */
  const bodies: readonly AutoMovieEngineXpbdBody[] = parent
    ? [child, parent]
    : [child];
  return (frame: IAutoMovieQuaternion): IAutoMovieVector3 => {
    function inertia(axis: IAutoMovieVector3): number {
      const v: IAutoMovieVector3 = rotateVector(
        frame,
        axis,
      );
      const inverse: number = bodies.reduce(
        (sum: number, body: AutoMovieEngineXpbdBody): number =>
          sum + dot(v, body.inverseInertia(v)),
        0,
      );
      if (inverse <= 0)
        throw new Error("Angular tracking needs a positive dynamic inertia");
      return 1 / inverse;
    }
    return {
      x: inertia(AXES[0]!),
      y: inertia(AXES[2]!),
      z: inertia(AXES[4]!),
    };
  };
}
