import type {
  IAutoMovieEnvironmentLightSet,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** Whether two sets light the scene by the same image. The label of a colour lights nothing. */
export function sameImage(
  a: IAutoMovieEnvironmentLightSet.IImage, b: IAutoMovieEnvironmentLightSet.IImage,
): boolean {
  return a.image === b.image && a.intensity === b.intensity && a.rotationDeg === b.rotationDeg &&
    (a.imageColorSpace ?? null) === (b.imageColorSpace ?? null) &&
    (["x", "y", "z", "w"] as const).every((key) =>
      (a.rotation?.[key] ?? LEVEL[key]) === (b.rotation?.[key] ?? LEVEL[key])) &&
    (["r", "g", "b", "a"] as const).every((key) => a.background?.[key] === b.background?.[key]);
}

/** The turn of an image that states none. */
const LEVEL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
