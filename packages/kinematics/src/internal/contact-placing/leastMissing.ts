import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { IReachSpot } from "./IReachSpot";

/**
 * Metres by which a chain has to be longer to hold one allowed place from all of its far spots.
 *
 * The farthest spot decides what a place asks for. The places that have the same farthest spot lie on one side
 * of a line for each other spot, because the squares of two distances differ by a linear term. The nearest
 * allowed one to that spot among them asks for the least, so one search for each spot gives the length, also
 * where a hole of the least reach takes the best place away.
 */
export function leastMissing(props: {
  readonly spots: readonly IReachSpot[];

  /** Greatest reach of the chain as it is, metres. */
  readonly most: number;

  /** Who states the lines on which two spots are equally far. */
  readonly by: IAutoMovieStagingOpponent;

  /** The allowed place that is nearest to one and lies inside of further lines. */
  readonly nearest: (
    to: IPlanePoint,
    within: readonly IPlaceShape[],
  ) => IPlanePoint | null;
}): number {
  const { most, by, nearest } = props;
  const spots: readonly IReachSpot[] = props.spots.filter(({ far }) => far);
  return spots.reduce((least, spot, index) => {
    // Of those over the same point the farthest from the plane is farther everywhere, so it alone counts.
    const isCovered: boolean = spots.some((other, at) =>
      other.x === spot.x && other.z === spot.z &&
      (Math.abs(other.height) > Math.abs(spot.height) || (Math.abs(other.height) === Math.abs(spot.height) && at < index)),
    );
    if (isCovered) return least;
    const place: IPlanePoint | null = nearest(
      spot,
      spots.flatMap((other) =>
        other.x === spot.x && other.z === spot.z ? [] : [farther(spot, other, by)],
      ),
    );
    return place === null
      ? least
      : Math.min(least, AutoMovieGeometryMath.hypot(place.x - spot.x, place.z - spot.z, spot.height) - most);
  }, Infinity);
}

/** The line inside of which one spot is no nearer than another one. */
function farther(
  spot: IReachSpot,
  other: IReachSpot,
  by: IAutoMovieStagingOpponent,
): IPlaceShape {
  const [x, z] = [spot.x - other.x, spot.z - other.z];
  const distance: number = Math.sqrt(x * x + z * z);
  const squared = (one: IReachSpot): number =>
    one.x * one.x + one.z * one.z + one.height * one.height;
  return {
    type: "edge",
    x: x / distance,
    z: z / distance,
    size: (squared(spot) - squared(other)) / (2 * distance),
    by,
  };
}
