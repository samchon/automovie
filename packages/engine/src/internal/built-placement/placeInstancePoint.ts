import type {
  IAutoMovieInstanceSetDesign,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Place one layout-local point under the set's anchor and base heading.
 */
export function placeInstancePoint(
  set: IAutoMovieInstanceSetDesign,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  const radians: number = (set.facingDeg * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  return {
    x: set.anchor.x + point.x * cosine + point.z * sine,
    y: set.anchor.y + point.y,
    z: set.anchor.z - point.x * sine + point.z * cosine,
  };
}
