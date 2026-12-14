import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The direction up out of an edge's underside: its frame's -Y. */
export function above(edge: IAutoMovieRigidTransform): IAutoMovieVector3 {
  return AutoMovieCoreVector3.normalize(
    AutoMovieCoreQuaternion.rotateVector(edge.rotation, { x: 0, y: -1, z: 0 }),
  );
}
