import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryAxisDirection } from "../../../geometry/primitive/AutoMovieGeometryAxisDirection";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ICurvePlace } from "./ICurvePlace";

/**
 * Carry a normal between two places of a curve by double reflection.
 *
 * It reflects by the chord, then by the difference of the reflected tangent and
 * the new one.
 */
export function transportChartAxis(
  from: ICurvePlace,
  to: ICurvePlace,
  axis: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  const { dot, sub } = AutoMovieGeometrySolidVector;
  const { reflect } = AutoMovieGeometryAxisDirection;
  const chord: AutoMovieVector3Tuple = sub(to.point, from.point);
  if (chord.every((value: number): boolean => value === 0)) return axis;
  const square: number = dot(chord, chord);
  const mirrored: AutoMovieVector3Tuple = reflect(axis, chord, square);
  const turned: AutoMovieVector3Tuple = sub(
    to.tangent,
    reflect(from.tangent, chord, square),
  );
  return reflect(mirrored, turned, dot(turned, turned));
}
