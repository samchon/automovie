import type { AutoMovieGeometryPlanarSupport } from "../../kinematics/inverse/AutoMovieGeometryPlanarSupport";

/** The extrema of cosine, at the ends or at an integral half-turn. */
export function boundPlanarSupportCosine(
  range: AutoMovieGeometryPlanarSupport.IBounds,
  offset: number = 0,
): AutoMovieGeometryPlanarSupport.IBounds {
  const tau: number = 2 * Math.PI;
  const low: number = range.minimum + offset;
  const high: number = range.maximum + offset;
  const ends: readonly [number, number] = [Math.cos(low), Math.cos(high)];
  return {
    minimum:
      Math.ceil((low - Math.PI) / tau) <= Math.floor((high - Math.PI) / tau)
        ? -1
        : Math.min(...ends),
    maximum:
      Math.ceil(low / tau) <= Math.floor(high / tau)
        ? 1
        : Math.max(...ends),
  };
}
