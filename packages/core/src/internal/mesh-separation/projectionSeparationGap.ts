import { AutoMovieGeometryMath } from "@automovie/geometry";
const adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;

/** Round a positive interval gap down to a distance bound in metres. */
export function projectionSeparationGap(
  leftLow: number,
  leftHigh: number,
  rightLow: number,
  rightHigh: number,
  normUpper: number,
): number {
  const gap: number = Math.max(
    adjacentFloat64(leftLow - rightHigh, false),
    adjacentFloat64(rightLow - leftHigh, false),
  );
  return gap > 0 ? Math.max(0, adjacentFloat64(gap / normUpper, false)) : 0;
}
