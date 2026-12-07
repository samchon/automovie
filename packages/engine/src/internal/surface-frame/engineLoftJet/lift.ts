import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSurfaceJet,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineSplineCurve } from "../../../geometry/AutoMovieEngineSplineCurve";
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
    AutoMovieEngineSplineCurve.jet(x, n, t),
  );
  const [w0, w1, w2] = prepared.directions as [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ];
  jet.p = AutoMovieEngineSolidVector.sum(jet.p, AutoMovieEngineSolidVector.scale(w0, h[0]![0]));
  jet.s = AutoMovieEngineSolidVector.sum(
    jet.s,
    AutoMovieEngineSolidVector.scale(w0, h[1]![0]),
    AutoMovieEngineSolidVector.scale(w1, h[0]![0]),
  );
  jet.t = AutoMovieEngineSolidVector.sum(jet.t, AutoMovieEngineSolidVector.scale(w0, h[0]![2]));
  jet.ss = AutoMovieEngineSolidVector.sum(
    jet.ss,
    AutoMovieEngineSolidVector.scale(w0, h[2]![0]),
    AutoMovieEngineSolidVector.scale(w1, 2 * h[1]![0]),
    AutoMovieEngineSolidVector.scale(w2, h[0]![0]),
  );
  jet.st = AutoMovieEngineSolidVector.sum(
    jet.st,
    AutoMovieEngineSolidVector.scale(w0, h[1]![2]),
    AutoMovieEngineSolidVector.scale(w1, h[0]![2]),
  );
  jet.tt = AutoMovieEngineSolidVector.sum(jet.tt, AutoMovieEngineSolidVector.scale(w0, h[0]![4]));
}
