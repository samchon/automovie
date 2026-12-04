import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/** Read the finite metre norm of the same reconstructed witness difference. */
export function segmentResidualDistance(x: number, y: number, z: number): number {
  const distance: number = Math.hypot(x, y, z);
  if (AutoMovieEngineMath.overflowsBinary64(distance))
    throw new Error(
      "Segment proximity cannot represent its witness distance.",
    );
  return distance;
}
