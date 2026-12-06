import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { shortestArcBetween } from "../../rotation/shortestArcBetween";
import { BASIS_AXES } from "./BASIS_AXES";

/**
 * Turn the identity basis by the shortest arc that carries axis `axis` onto
 * `direction`.
 *
 * Sets that column to `direction` exactly.
 */
export function alignedBasis(
  axis: number,
  direction: IAutoMovieVector3,
): IAutoMovieVector3[] {
  const turn: IAutoMovieQuaternion = shortestArcBetween(
    BASIS_AXES[axis]!,
    direction,
  );
  return BASIS_AXES.map(
    (canonical: IAutoMovieVector3, at: number): IAutoMovieVector3 =>
      at === axis
        ? direction
        : rotateVector(turn, canonical),
  );
}
