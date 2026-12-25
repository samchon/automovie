import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlaceState } from "./IPlaceState";

/** See one moving place from another one, in the axes of the latter. Both are given in the same axes. */
export function placeSeenFrom(
  around: IPlaceState,
  there: IPlaceState,
): IPlaceState {
  const { cross, scale, subtract } = AutoMovieGeometryVector3;
  const back: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
    around.at.rotation,
  );
  const seen = (vector: IAutoMovieVector3): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(
    back,
    vector,
  );
  const away: IAutoMovieVector3 = subtract(
    there.at.position,
    around.at.position,
  );
  const carried: IAutoMovieVector3 = scale(
    cross(around.velocity.angular, away),
    AutoMovieGeometryMath.radians(1),
  );
  return {
    at: {
      position: seen(away),
      rotation: AutoMovieGeometryQuaternion.multiply(back, there.at.rotation),
    },
    velocity: {
      linear: seen(
        subtract(
          subtract(there.velocity.linear, around.velocity.linear),
          carried,
        ),
      ),
      angular: seen(subtract(there.velocity.angular, around.velocity.angular)),
    },
  };
}
