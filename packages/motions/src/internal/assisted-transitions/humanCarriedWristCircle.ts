import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  ICarriedWristCircle,
} from "./human-carried-wrist-circle/ICarriedWristCircle";

/**
 * The wrist and the shoulder project to two radii in the plane orthogonal to
 * the contact normal. Aligning those radii minimizes their separation while
 * preserving the exact contact point and palm normal.
 */
export function humanCarriedWristCircle(
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
  shoulder: IAutoMovieVector3,
): ICarriedWristCircle {
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(normal);
  const hand: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(wrist, point);
  const arm: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    shoulder,
    point,
  );
  const handAxial: number = AutoMovieCoreVector3.dot(hand, axis);
  const armAxial: number = AutoMovieCoreVector3.dot(arm, axis);
  const handRadius: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    hand,
    axis,
    -handAxial,
  );
  const armRadius: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    arm,
    axis,
    -armAxial,
  );
  return {
    distance: Math.hypot(
      armAxial - handAxial,
      AutoMovieCoreVector3.length(armRadius) - AutoMovieCoreVector3.length(handRadius),
    ),
    degrees:
      (Math.atan2(
        AutoMovieCoreVector3.dot(axis, AutoMovieCoreVector3.cross(handRadius, armRadius)),
        AutoMovieCoreVector3.dot(handRadius, armRadius),
      ) *
        180) /
      Math.PI,
  };
}
