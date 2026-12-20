import { AutoMovieGeometryJointRomOperations } from "@automovie/geometry";
const ROM_TOLERANCE = AutoMovieGeometryJointRomOperations.ROM_TOLERANCE;

export function curlChainContactResolution(
  reach: number,
  lever: number,
): number {
  return (ROM_TOLERANCE * reach) / lever;
}
