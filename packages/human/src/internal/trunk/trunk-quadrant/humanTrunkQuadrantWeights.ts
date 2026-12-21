import { AutoMovieGeometryStationHermite } from "@automovie/geometry";

/** Quintic Hermite position, slope and curvature weights on the unit interval. */
export function humanTrunkQuadrantWeights(u: number): [number[], number[], number[]] {
  return [
    AutoMovieGeometryStationHermite.weights(u, 1, 0, true),
    AutoMovieGeometryStationHermite.weights(u, 1, 1, true),
    AutoMovieGeometryStationHermite.weights(u, 1, 2, true),
  ];
}
