import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";

/** Place what is stated in the axes of a moving place in the axes in which that place is stated. */
export function placeCarried(
  around: IPlaceState,
  inner: IPlaceState,
): IPlaceState {
  const { add, cross, scale } = AutoMovieGeometryVector3;
  const { multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
  const seen = (vector: IAutoMovieVector3): IAutoMovieVector3 => rotateVector(
    around.at.rotation,
    vector,
  );
  const away: IAutoMovieVector3 = seen(inner.at.position);
  const carried: IAutoMovieVector3 = scale(
    cross(around.velocity.angular, away),
    AutoMovieGeometryMath.radians(1),
  );
  return {
    at: {
      position: add(around.at.position, away),
      rotation: normalize(multiply(around.at.rotation, inner.at.rotation)),
    },
    velocity: {
      linear: add(
        add(around.velocity.linear, carried),
        seen(inner.velocity.linear),
      ),
      angular: add(around.velocity.angular, seen(inner.velocity.angular)),
    },
  };
}
