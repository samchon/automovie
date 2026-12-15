import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";

/**
 * A reader of the squared-radian turn from a raw candidate rotation to the
 * normalized reference.
 */
export function prepareTurn(
  reference: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => number {
  return (rotation: IAutoMovieQuaternion): number => {
    const angle: number = AutoMovieCoreQuaternion.angle(
      AutoMovieCoreQuaternion.normalize(rotation),
      reference,
    );
    return angle * angle;
  };
}
