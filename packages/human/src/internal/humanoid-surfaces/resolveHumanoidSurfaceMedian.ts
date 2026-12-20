import type { AutoMovieHumanoidRegion } from "@automovie/interface";

export function resolveHumanoidSurfaceMedian(
  region: AutoMovieHumanoidRegion,
): boolean {
  return (
    !region.endsWith("Left") &&
    !region.endsWith("Right") &&
    region !== "liver" &&
    region !== "spleen"
  );
}
