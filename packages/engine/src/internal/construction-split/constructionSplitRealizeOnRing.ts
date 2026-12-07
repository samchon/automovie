import type {
  IAutoMovieConstructionBandEdge,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

/*
 * The host's end ring at a phase that runs at `rate` radians per radian of
 * clock, as a loop point.
 */
export function constructionSplitRealizeOnRing(
  host: IAutoMovieSolidSurface,
  station: number,
  phase: number,
  rate: number,
): IAutoMovieConstructionBandEdge.ILoopJet {
  const j: IAutoMovieSolidSurface.IJet = host.jet(station, phase);
  return {
    p: [j.p[0], j.p[1], j.p[2]],
    d1: AutoMovieEngineSolidVector.scale(j.v, rate),
    d2: AutoMovieEngineSolidVector.scale(j.vv, rate * rate),
  };
}
