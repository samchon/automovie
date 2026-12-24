import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../../vectors/vector3/addScaled";
import { dot } from "../../vectors/vector3/dot";
import { scale } from "../../vectors/vector3/scale";
import { subtract } from "../../vectors/vector3/subtract";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";

/**
 * Intersect a line with a sphere.
 *
 * The half chord comes from the line's own distance to the centre, so a start
 * far away loses no digits to the difference of two large squares.
 *
 * @param along The line's unit direction.
 */
export function spanSphere(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  radius: number,
): IPhysicalShapeRaySpan | undefined {
  const away: IAutoMovieVector3 = subtract(from, centre);
  const middle: number = -dot(away, along);
  const across: IAutoMovieVector3 = addScaled(away, along, middle);
  const square: number = radius * radius - dot(across, across);
  if (square < 0) return undefined;
  const half: number = Math.sqrt(square);
  return {
    enter: middle - half,
    leave: middle + half,
    normal: scale(addScaled(across, along, -half), 1 / radius),
  };
}
