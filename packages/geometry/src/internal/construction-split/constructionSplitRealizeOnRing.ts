import type {
  IAutoMovieConstructionBandEdge,
} from "../../geometry/construction/IAutoMovieConstructionBandEdge";
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/*
 * The host's end ring at a phase that runs at `rate` radians per radian of
 * clock, as a loop point.
 */
export function constructionSplitRealizeOnRing(
  host: IAutoMovieSolidSurface,
  station: number,
  phase: number,
  rate: number,
): ReturnType<IAutoMovieConstructionBandEdge.Loop> {
  const sampled = host.jet(station, phase);
  if (!sampled.success) return sampled;
  const j: IAutoMovieSolidSurface.IJet = sampled.value;
  return {
    ...sampled,
    value: {
      p: [...j.p],
      d1: AutoMovieGeometrySolidVector.scale(j.v, rate),
      d2: AutoMovieGeometrySolidVector.scale(j.vv, rate * rate),
    },
  };
}
