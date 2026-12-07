import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";

/**
 * A reader of the squared-radian turn from a raw candidate rotation to the
 * normalized reference.
 */
export function prepareTurn(
  reference: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => number {
  return (rotation: IAutoMovieQuaternion): number => {
    const angle: number = AutoMovieEngineQuaternion.angle(
      AutoMovieEngineQuaternion.normalize(rotation),
      reference,
    );
    return angle * angle;
  };
}
