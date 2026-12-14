import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSurfaceJet,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../../geometry/AutoMovieCoreSolidVector";
import { AutoMovieCoreSplineCurve } from "../../../geometry/AutoMovieCoreSplineCurve";
import type { ILift } from "./ILift";
import type { SectionJetRow } from "./SectionJetRow";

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
    AutoMovieCoreSplineCurve.jet(x, n, t),
  );
  const [w0, w1, w2] = prepared.directions as [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ];
  jet.p = AutoMovieCoreSolidVector.sum(jet.p, AutoMovieCoreSolidVector.scale(w0, h[0]![0]));
  jet.s = AutoMovieCoreSolidVector.sum(
    jet.s,
    AutoMovieCoreSolidVector.scale(w0, h[1]![0]),
    AutoMovieCoreSolidVector.scale(w1, h[0]![0]),
  );
  jet.t = AutoMovieCoreSolidVector.sum(jet.t, AutoMovieCoreSolidVector.scale(w0, h[0]![2]));
  jet.ss = AutoMovieCoreSolidVector.sum(
    jet.ss,
    AutoMovieCoreSolidVector.scale(w0, h[2]![0]),
    AutoMovieCoreSolidVector.scale(w1, 2 * h[1]![0]),
    AutoMovieCoreSolidVector.scale(w2, h[0]![0]),
  );
  jet.st = AutoMovieCoreSolidVector.sum(
    jet.st,
    AutoMovieCoreSolidVector.scale(w0, h[1]![2]),
    AutoMovieCoreSolidVector.scale(w1, h[0]![2]),
  );
  jet.tt = AutoMovieCoreSolidVector.sum(jet.tt, AutoMovieCoreSolidVector.scale(w0, h[0]![4]));
}
