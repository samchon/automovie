import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareWalkLegCapsulesApartFrom as apartFrom } from "./prepareWalkLegCapsulesApartFrom";

/**
 * Prepare one capsule axis for its segment-distance tests (Ericson 2005,
 * Real-Time Collision Detection, 5.1.9).
 * Parameter from: The axis's first endpoint, world metres.
 * Parameter to: The axis's second endpoint, world metres.
 * Returns: The least distance, metres, from this axis to another segment
 * given by its endpoints.
 */
export function prepareWalkLegCapsulesApart(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (otherFrom: IAutoMovieVector3, otherTo: IAutoMovieVector3) => number {
  const direction: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    to,
    from,
  );
  const squared: number = AutoMovieCoreVector3.dot(direction, direction);
  return (otherFrom: IAutoMovieVector3, otherTo: IAutoMovieVector3): number =>
    apartFrom(from, direction, squared, otherFrom, otherTo);
}
