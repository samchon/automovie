import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { IReachSpot } from "./IReachSpot";

/**
 * Metres by which a chain has to be longer to hold one allowed place from all of its far spots.
 *
 * The place that asks for the least is the nearest one to a single spot, or it is equally far from two of
 * them. Those places make a line in the plane, because the squares of both distances differ by
 * a linear term. So one search for each spot and for each pair gives the length, and one
 * more proves that no shorter one serves. Only where a hole of the least reach hides a shorter
 * one, the length below the found one is halved down to it.
 */
export function leastMissing(props: {
  readonly spots: readonly IReachSpot[];

  /** Greatest reach of the chain as it is, metres. */
  readonly most: number;

  /** Metres to which the answer is told. */
  readonly told: number;

  /** Who states the lines on which two spots are equally far. */
  readonly by: IAutoMovieStagingOpponent;

  /** The allowed place that is nearest to one, on further lines where they are given. */
  readonly nearest: (
    to: IPlanePoint,
    on: readonly IPlaceShape[],
  ) => IPlanePoint | null;

  /** Whether a chain that is longer by some metres holds an allowed place. */
  readonly serves: (grown: number) => boolean;
}): number {
  const { most, told, by, nearest, serves } = props;
  const spots: readonly IReachSpot[] = props.spots.filter(({ far }) => far);
  const missingAt = (place: IPlanePoint): number => spots.reduce(
    (greatest, { x, z, height }) => Math.max(greatest, AutoMovieGeometryMath.hypot(place.x - x, place.z - z, height)),
    0,
  ) - most;
  const places: readonly (IPlanePoint | null)[] = spots.flatMap((spot, index) => [
    nearest(spot, []),
    ...spots.slice(0, index).flatMap((other) => {
      const line: readonly IPlaceShape[] = equallyFar(spot, other, by);
      return line.length === 0 ? [] : [nearest(spot, line)];
    }),
  ]);
  const found: number = places.reduce<number>(
    (least, place) => (place ? Math.min(least, missingAt(place)) : least),
    Infinity,
  );
  return serves(found - told)
    ? AutoMovieGeometryMath.bracketedBisection(
        (grown) => !serves(grown),
        0,
        found,
        told,
      )
    : found;
}

/** Both sides of the line whose places are equally far from two spots, none where one lies over the other. */
function equallyFar(
  a: IReachSpot,
  b: IReachSpot,
  by: IAutoMovieStagingOpponent,
): readonly IPlaceShape[] {
  const [x, z] = [b.x - a.x, b.z - a.z];
  const distance: number = Math.sqrt(x * x + z * z);
  if (distance === 0) return [];
  const squared = (spot: IReachSpot): number =>
    spot.x * spot.x + spot.z * spot.z + spot.height * spot.height;
  const size: number = (squared(b) - squared(a)) / (2 * distance);
  return [1, -1].map((side) => ({
    type: "edge",
    x: (side * x) / distance,
    z: (side * z) / distance,
    size: side * size,
    by,
  }));
}
