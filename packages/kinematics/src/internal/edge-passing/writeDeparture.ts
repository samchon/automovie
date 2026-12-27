import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { IDeparting } from "./IDeparting";

/**
 * Write a way that was found as differences from the movement, the joints and the root each by themselves.
 *
 * @param curves One for each coordinate in radians or metres, then the three shifts of a root. All
 *   share their seconds.
 */
export function writeDeparture(
  rig: Pick<IAutoMovieResolvedRig, "coordinates">,
  { body, coordinates, holder, interval, root, follow }: IDeparting,
  curves: readonly IAutoMovieStagedCurve[],
  followed: readonly IAutoMovieStagedCurve[],
): readonly IAutoMovieResolvedPieces[] {
  const none: IAutoMovieResolvedPieces = {
    body,
    interval,
    holder: -1,
    place: null,
    attitude: null,
    coordinates: rig.coordinates.map(() => null),
    still: new Float64Array(rig.coordinates.length),
  };
  const parts: IAutoMovieResolvedPieces[] = [];
  const driven = new Map(
    coordinates.map((coordinate, index) => [coordinate, curves[index]!]),
  );
  const held = new Map(
    follow.map((coordinate, index) => [coordinate, followed[index]!]),
  );
  if (coordinates.length > 0 || held.size > 0)
    parts.push({
      ...none,
      coordinates: rig.coordinates.map((
        { unit },
        coordinate,
      ): IAutoMovieStagedCurve | null => {
        const curve = driven.get(coordinate);
        if (curve === undefined) return held.get(coordinate) ?? null;
        return unit === "deg" ? { ...curve, coefficients: curve.coefficients.map(AutoMovieGeometryMath.degrees) } : curve;
      }),
    });
  if (root) {
    const { times } = curves[coordinates.length]!;
    const coefficients: Float64Array = new Float64Array(
      12 * (times.length - 1),
    );
    for (const [axis, curve] of curves.slice(coordinates.length).entries())
      for (let piece: number = 0; piece < times.length - 1; ++piece)
        coefficients.set(curve.coefficients.subarray(4 * piece, 4 * piece + 4), 4 * (3 * piece + axis));
    parts.push({
      ...none,
      holder,
      place: { kind: "place", width: 3, times, coefficients },
    });
  }
  return parts;
}
