import type { IAutoMovieFilmView } from "@automovie/interface";

/**
 * Derive the near-plane frustum bounds from a lens and sensor window.
 *
 * @reference [OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD): the window of
 * a lens and its film
 */
export function projection(
  lens: IAutoMovieFilmView["lens"],
): IAutoMovieFilmView.IProjection | null {
  const { near, far, focalLength, sensorWidth, sensorHeight, shiftX, shiftY } = lens;
  if (
    near <= 0 ||
    far <= near ||
    focalLength <= 0 ||
    sensorWidth <= 0 ||
    sensorHeight <= 0
  )
    return null;
  const left: number = (shiftX - sensorWidth / 2) / focalLength * near;
  const right: number = (shiftX + sensorWidth / 2) / focalLength * near;
  const bottom: number = (shiftY - sensorHeight / 2) / focalLength * near;
  const top: number = (shiftY + sensorHeight / 2) / focalLength * near;
  // Own-arithmetic overflow check on frustum edge division.
  return left < right && bottom < top &&
    Math.abs(left) !== Infinity && Math.abs(right) !== Infinity &&
    Math.abs(bottom) !== Infinity && Math.abs(top) !== Infinity
    ? { near, far, left, right, bottom, top } : null;
}
