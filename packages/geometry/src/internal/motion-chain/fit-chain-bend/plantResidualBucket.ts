import { AutoMovieGeometryPlantResidualEpsilon } from "../../../motion/chain/AutoMovieGeometryPlantResidualEpsilon";

/**
 * Place actual model-metre residual in the existing pin-accuracy bucket.
 */
export function plantResidualBucket(residual: number): number {
  return Math.floor(residual / AutoMovieGeometryPlantResidualEpsilon);
}
