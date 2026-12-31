import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";

/** Rounding of a direction normalized and turned in binary64. */
const TOLERANCE: number = 64 * Number.EPSILON;

/** Refuse fixed chart directions that are not unit and square, or return null. */
export function admitChartDirections(
  name: string,
  u: AutoMovieVector3Tuple,
  v: AutoMovieVector3Tuple,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | null {
  const square: boolean =
    Math.abs(hypotBinary64(u[0], u[1], u[2]) - 1) <= TOLERANCE &&
    Math.abs(hypotBinary64(v[0], v[1], v[2]) - 1) <= TOLERANCE &&
    Math.abs(u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) <= TOLERANCE;
  return square
    ? null
    : refuseGeometry("surface", `${name} chart directions must be unit and perpendicular`);
}
