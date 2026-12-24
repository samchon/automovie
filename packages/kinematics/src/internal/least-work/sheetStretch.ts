import {
  AutoMovieGeometryMath,
  type AutoMovieGeometrySurfaceLineOperations,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILaidStretch } from "./ILaidStretch";

/** Share of the length of a line within which two places on it are one that two triangles share. */
const ONE = 1e-9;

/** How many times as far as the line moves its surface is followed along it, the shortest way first. */
const REACHES: readonly number[] = [1, 4, 16];

/**
 * Bound how steep a mesh or a ground is against a line all around the place at which the line meets it,
 * or give `null` where the line can leave it.
 *
 * Within the tube that the line can come into, the surface has to be one sheet that faces the line. Its
 * place along the line then changes over the tube by no more than its steepest part allows, `m`. Another
 * sheet that some line of the tube meets first would come to the middle line within `m` too. So the tube
 * is read from `m` before the start of the line to `2 m` behind the place, and the middle line may pass
 * through the surface only once there.
 *
 * @param start Where the line starts half way, in the axes of the solid.
 * @param along Its unit direction there.
 * @param moved Metres that the line can move across against the solid from there.
 * @param turned Radians that the solid can turn from there.
 * @param distance Metres to the place that it meets half way.
 * @param sunk Metres before its start from which the line meets a surface.
 */
export function sheetStretch(
  { crossings, sheet }: AutoMovieGeometrySurfaceLineOperations.ISurfaceLineBody,
  start: IAutoMovieVector3, along: IAutoMovieVector3, moved: number, turned: number, distance: number, sunk: number,
): ILaidStretch | null {
  const [sine, cosine] = [
    AutoMovieGeometryMath.sin(turned),
    AutoMovieGeometryMath.cos(turned),
  ];
  const least: number = moved + sine * Math.abs(distance);
  if (sheet === null || !(least > 0) || cosine <= 0) return null;
  for (const reach of REACHES) {
    const margin: number = reach * least;
    const [near, far]: readonly [number, number] = [
      -sunk - margin,
      distance + 2 * margin,
    ];
    const radius: number = moved + sine * Math.max(-near, far);
    // A longer tube holds all that a shorter one does, so it is no better.
    const found = sheet(start, along, radius, near, far);
    if (found === null) return null;
    const met: readonly number[] = crossings(start, along, near).flatMap(
      (one) => (one.distance <= far ? [one.distance] : []),
    );
    if (met.some((one) => Math.abs(one - distance) > ONE * (far - near)))
      return null;
    const open: number = AutoMovieGeometryMath.acos(Math.min(1, found.against)) +
      turned;
    if (open >= Math.PI / 2) return null;
    const spread: number = AutoMovieGeometryMath.tan(open) * radius +
      (1 -
      cosine) * Math.max(-near, far);
    if (spread <= margin)
      return { steep: 1 / AutoMovieGeometryMath.cos(open), spread, bend: found.bend, flat: found.flat };
  }
  return null;
}
