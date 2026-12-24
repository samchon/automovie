import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/*
 * The absolute normal curvature of a surface across a curve: in the direction
 * `d = n x T` square to the curve's tangent `T` in the tangent plane, `|II(d,
 * d) / I(d, d)|`.
 * Parameter j: The surface's jet at the point.
 * Parameter tangent: The curve's tangent there.
 * Returns: The curvature, 1 per mm, 0 where the chart degenerates.
 */
export function createConstructionWidthsAcross(
  j: IAutoMovieSolidSurface.IJet,
  tangent: AutoMovieVector3Tuple,
): number {
  const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(j.u, j.v);
  const ln: number = AutoMovieGeometrySolidVector.norm(n);
  if (ln <= 0) return 0;
  const unit: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    n,
    1 / ln,
  );
  const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    unit,
    tangent,
  );
  // d = a S_u + b S_v by the first fundamental form.
  const E: number = AutoMovieGeometrySolidVector.dot(j.u, j.u);
  const F: number = AutoMovieGeometrySolidVector.dot(j.u, j.v);
  const G: number = AutoMovieGeometrySolidVector.dot(j.v, j.v);
  const du: number = AutoMovieGeometrySolidVector.dot(d, j.u);
  const dv: number = AutoMovieGeometrySolidVector.dot(d, j.v);
  const det: number = E * G - F * F;
  if (det <= 0) return 0;
  const a: number = (G * du - F * dv) / det;
  const b: number = (E * dv - F * du) / det;
  const first: number = a * a * E + 2 * a * b * F + b * b * G;
  if (first <= 0) return 0;
  const second: number =
    a * a * AutoMovieGeometrySolidVector.dot(j.uu, unit) +
    2 * a * b * AutoMovieGeometrySolidVector.dot(j.uv, unit) +
    b * b * AutoMovieGeometrySolidVector.dot(j.vv, unit);
  return Math.abs(second / first);
}
