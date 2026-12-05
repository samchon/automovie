import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/** Round a positive interval gap down to a distance bound in metres. */
export function projectionSeparationGap(
  leftLow: number,
  leftHigh: number,
  rightLow: number,
  rightHigh: number,
  normUpper: number,
): number {
  const gap: number = Math.max(
    AutoMovieEngineMath.adjacentFloat64(leftLow - rightHigh, false),
    AutoMovieEngineMath.adjacentFloat64(rightLow - leftHigh, false),
  );
  return gap > 0
    ? Math.max(0, AutoMovieEngineMath.adjacentFloat64(gap / normUpper, false))
    : 0;
}
