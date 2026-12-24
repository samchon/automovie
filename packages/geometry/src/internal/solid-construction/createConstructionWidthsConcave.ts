import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieConstructionWidths } from "../../geometry/construction/IAutoMovieConstructionWidths";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/*
 * The greater principal curvature of one side's surface at a traced point,
 * signed positive where the surface turns toward its outward normal, the side
 * a fold's ball rolls on: the inverse of the largest ball that touches the
 * surface there without cutting it.
 *
 * The surface offset by `d` along its normal is regular while `(1 - d k1)(1 -
 * d k2) > 0` for the principal curvatures toward that normal, and has a
 * cuspidal edge where either reaches `1 / d` (Hartmann, Geometry and
 * Algorithms for Computer Aided Design, lemma 5.2; Patrikalakis and Maekawa,
 * Shape Interrogation, eq. 11.28). A rolling ball's centre runs on that
 * offset, so its radius must stay under `1 / max(k1, k2)`. The curvatures are
 * the roots of `k^2 - 2 H k + K`, `H` and `K` the mean and Gaussian
 * curvatures from the two fundamental forms; the outward normal is the
 * host's, and the part's turned inward for a diff, as `turn` reads them.
 * Parameter curve: The traced curve and its sides.
 * Parameter p: The traced point.
 * Parameter side: Which surface.
 * Returns: The curvature, 1 per mm; 0 or less where the surface turns away
 * from the fold in every direction or its chart degenerates.
 */
export function createConstructionWidthsConcave(
  curve: IAutoMovieConstructionWidths.ITraced,
  p: IAutoMovieSolidIntersection.IPoint,
  side: "part" | "host",
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const face: IAutoMovieSolidSurface = curve.host.faces[p.face]!;
  const sample =
    side === "part" ? curve.part.jet(p.s, p.phi) : face.jet(p.y, p.theta);
  if (!sample.success) return sample;
  const j = sample.value;
  const sign: number =
    side === "part"
      ? curve.part.orientation * (curve.diff ? -1 : 1)
      : face.orientation;
  const n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(j.u, j.v);
  const length: number = AutoMovieGeometrySolidVector.norm(n);
  const E: number = AutoMovieGeometrySolidVector.dot(j.u, j.u);
  const F: number = AutoMovieGeometrySolidVector.dot(j.u, j.v);
  const G: number = AutoMovieGeometrySolidVector.dot(j.v, j.v);
  const det: number = E * G - F * F;
  if (length <= 0 || det <= 0) return { success: true, value: 0 };

  // The second fundamental form along the outward normal.
  const L: number = (sign * AutoMovieGeometrySolidVector.dot(j.uu, n)) / length;
  const M: number = (sign * AutoMovieGeometrySolidVector.dot(j.uv, n)) / length;
  const N: number = (sign * AutoMovieGeometrySolidVector.dot(j.vv, n)) / length;
  const mean: number = (E * N - 2 * F * M + G * L) / (2 * det);
  const gauss: number = (L * N - M * M) / det;
  return {
    success: true,
    value: mean + Math.sqrt(Math.max(0, mean * mean - gauss)),
  };
}
