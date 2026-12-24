import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "./IMoving";

/** Tell how a frame moves that moves itself in the axes of a moving bearer. */
export function carryMotion(bearer: IMoving, own: IMoving): IMoving {
  const { rotation }: IAutoMovieRigidTransform = bearer.at;
  const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    own.at.position,
  );
  const swing: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.cross(bearer.velocity.angular, arm),
    AutoMovieGeometryMath.radians(1),
  );
  return {
    at: {
      position: AutoMovieGeometryVector3.add(bearer.at.position, arm),
      rotation: AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(rotation, own.at.rotation),
      ),
    },
    velocity: {
      linear: AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.add(bearer.velocity.linear, swing),
        AutoMovieGeometryQuaternion.rotateVector(rotation, own.velocity.linear),
      ),
      angular: AutoMovieGeometryVector3.add(
        bearer.velocity.angular,
        AutoMovieGeometryQuaternion.rotateVector(rotation, own.velocity.angular),
      ),
    },
  };
}
