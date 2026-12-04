import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/** Measure the residual in metres with the scale-safe Euclidean norm. */
export function measureLength(x: number, y: number, z: number): number {
  const distance: number = Math.hypot(x, y, z);
  if (AutoMovieEngineMath.overflowsBinary64(distance))
    throw new Error("Segment proximity cannot represent its witness distance.");
  return distance;
}
