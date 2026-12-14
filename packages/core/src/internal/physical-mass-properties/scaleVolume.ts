import type { IAutoMovieTransform } from "@automovie/interface";

/*
 * How much a transform's scale multiplies a solid's volume.
 */
export function scaleVolume(t: IAutoMovieTransform): number {
  return t.scale.x * t.scale.y * t.scale.z;
}
