import type { IAutoMovieEnvironmentLightSet } from "@automovie/interface";

/** Whether two sets light the scene by the same image. The label of a colour lights nothing. */
export function sameImage(
  a: IAutoMovieEnvironmentLightSet.IImage, b: IAutoMovieEnvironmentLightSet.IImage,
): boolean {
  return a.image === b.image && a.intensity === b.intensity && a.rotationDeg === b.rotationDeg &&
    (["r", "g", "b", "a"] as const).every((key) => a.background?.[key] === b.background?.[key]);
}
