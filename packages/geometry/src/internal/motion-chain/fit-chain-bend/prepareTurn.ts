import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A reader of the squared-radian turn from a raw candidate rotation to the
 * normalized reference.
 */
export function prepareTurn(
  reference: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => number {
  return (rotation: IAutoMovieQuaternion): number => {
    const angle: number = AutoMovieGeometryQuaternion.angle(
      AutoMovieGeometryQuaternion.normalize(rotation),
      reference,
    );
    return angle * angle;
  };
}
