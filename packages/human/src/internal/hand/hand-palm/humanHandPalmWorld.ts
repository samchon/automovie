import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Convert native reference axes to capture-world axes by reflecting Z at the
 * same scale.
 */
export function humanHandPalmWorld([
  x,
  y,
  z,
]: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
  return [x, y, -z];
}
