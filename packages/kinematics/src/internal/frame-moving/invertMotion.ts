import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMoving } from "./IMoving";

/** Tell how the axes in which a frame moves are seen to move from that frame. */
export function invertMotion(
  { at, velocity: { linear, angular } }: IMoving,
): IMoving {
  const back = (one: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.scale(
      AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(at.rotation),
        one,
      ),
      -1,
    );
  return {
    at: AutoMovieGeometryRigidTransform.inverse(at),
    velocity: {
      linear: back(
        AutoMovieGeometryVector3.addScaled(
          linear,
          AutoMovieGeometryVector3.cross(angular, at.position),
          -AutoMovieGeometryMath.radians(1),
        ),
      ),
      angular: back(angular),
    },
  };
}
