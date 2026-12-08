import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

/*
 * The absolute normal curvature of a surface across a curve: in the direction
 * `d = n x T` square to the curve's tangent `T` in the tangent plane, `|II(d,
 * d) / I(d, d)|`.
 * Parameter j: The surface's jet at the point.
 * Parameter tangent: The curve's tangent there.
 * Returns: The curvature, 1 per mm, 0 where the chart degenerates.
 */
export function createConstructionWidthsAcross(j: IAutoMovieSolidSurface.IJet, tangent: AutoMovieVector3Tuple): number {
  const n: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(j.u, j.v);
  const ln: number = AutoMovieEngineSolidVector.norm(n);
  if (ln <= 0) return 0;
  const unit: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    n,
    1 / ln,
  );
  const d: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    unit,
    tangent,
  );
  // d = a S_u + b S_v by the first fundamental form.
  const E: number = AutoMovieEngineSolidVector.dot(j.u, j.u);
  const F: number = AutoMovieEngineSolidVector.dot(j.u, j.v);
  const G: number = AutoMovieEngineSolidVector.dot(j.v, j.v);
  const du: number = AutoMovieEngineSolidVector.dot(d, j.u);
  const dv: number = AutoMovieEngineSolidVector.dot(d, j.v);
  const det: number = E * G - F * F;
  if (det <= 0) return 0;
  const a: number = (G * du - F * dv) / det;
  const b: number = (E * dv - F * du) / det;
  const first: number = a * a * E + 2 * a * b * F + b * b * G;
  if (first <= 0) return 0;
  const second: number =
    a * a * AutoMovieEngineSolidVector.dot(j.uu, unit) +
    2 * a * b * AutoMovieEngineSolidVector.dot(j.uv, unit) +
    b * b * AutoMovieEngineSolidVector.dot(j.vv, unit);
  return Math.abs(second / first);
}
