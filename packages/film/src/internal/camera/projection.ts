import type { IAutoMovieFilmView } from "@automovie/interface";

// OpenUSD ab07024aeea8 pxr/base/gf/camera.cpp:309–337.
/**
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
