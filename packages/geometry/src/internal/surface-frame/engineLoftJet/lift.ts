import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { AutoMovieGeometrySplineCurve } from "../../../geometry/curve/AutoMovieGeometrySplineCurve";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSurfaceJet,
} from "@automovie/interface";

import type { ILift } from "./ILift";
import type { SectionJetRow } from "./SectionJetRow";
import { applyLiftFirstOrder } from "./applyLiftFirstOrder";

/**
 * Add the lift `h(s, t) w(s)`, `w = v x u`, and its derivatives to a jet.
 *
 * The lift is quintic where both layers carry its curvatures, with
 * `w' = v' x u + v x u'` and `w'' = v'' x u + 2 v' x u' + v x u''`.
 */
export function lift(
  jet: IAutoMovieLoftSurfaceJet,
  prepared: ILift,
  n: number,
  t: number,
): void {
  // The lift values interpolate over phase as the x block of a section.
  const h: SectionJetRow[] = prepared.c.map((x: number[]): SectionJetRow =>
    AutoMovieGeometrySplineCurve.jet(x, n, t),
  );
  const [w0, w1, w2] = prepared.directions as [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ];
  applyLiftFirstOrder(jet, w0, w1, h[0]![0], h[1]![0], h[0]![2]);
  jet.ss = AutoMovieGeometrySolidVector.sum(
    jet.ss,
    AutoMovieGeometrySolidVector.scale(w0, h[2]![0]),
    AutoMovieGeometrySolidVector.scale(w1, 2 * h[1]![0]),
    AutoMovieGeometrySolidVector.scale(w2, h[0]![0]),
  );
  jet.st = AutoMovieGeometrySolidVector.sum(
    jet.st,
    AutoMovieGeometrySolidVector.scale(w0, h[1]![2]),
    AutoMovieGeometrySolidVector.scale(w1, h[0]![2]),
  );
  jet.tt =
    AutoMovieGeometrySolidVector.sum(jet.tt, AutoMovieGeometrySolidVector.scale(w0, h[0]![4]));
}
