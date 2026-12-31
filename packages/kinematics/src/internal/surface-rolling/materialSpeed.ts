import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";

/** Velocity of the point of a moving frame that lies somewhere, metres a second. */
export function materialSpeed(
  { at, velocity }: IPlaceState,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const { add, cross, scale, subtract } = AutoMovieGeometryVector3;
  return add(
    velocity.linear,
    cross(
      scale(velocity.angular, AutoMovieGeometryMath.radians(1)),
      subtract(point, at.position),
    ),
  );
}
