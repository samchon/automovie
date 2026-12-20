import type { AutoMovieHumanoidRegion } from "@automovie/interface";

export function resolveHumanoidSurfaceTwin(
  region: AutoMovieHumanoidRegion,
): AutoMovieHumanoidRegion | undefined {
  if (region === "spleen") return "liver";
  return region.endsWith("Left")
    ? (region.replace(/Left$/, "Right") as AutoMovieHumanoidRegion)
    : undefined;
}
