import type { IAutoMovieFilmView } from "@automovie/interface";

import { productRatio } from "../arithmetic/productRatio";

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
  const orderedLens: boolean = near > 0 &&
    far > near &&
    focalLength > 0 &&
    sensorWidth > 0 &&
    sensorHeight > 0;
  if (!orderedLens) return null;
  function edge(shift: number, size: number): number {
    const offset = shift + size / 2;
    // Detect addition overflow before the near-plane scale can cancel it.
    if (Math.abs(offset) === Infinity)
      return productRatio([shift / 2 + size / 4, 2, near], [focalLength]);
    const slope = offset / focalLength;
    // Recover a finite edge after overflow or underflow in the slope.
    if (Math.abs(slope) === Infinity || (slope === 0 && offset !== 0))
      return productRatio([offset, near], [focalLength]);
    return slope * near;
  }
  const left = edge(shiftX, -sensorWidth);
  const right = edge(shiftX, sensorWidth);
  const bottom = edge(shiftY, -sensorHeight);
  const top = edge(shiftY, sensorHeight);
  // Own-arithmetic overflow check on frustum edge division.
  return left < right && bottom < top &&
    Math.abs(left) !== Infinity && Math.abs(right) !== Infinity &&
    Math.abs(bottom) !== Infinity && Math.abs(top) !== Infinity
    ? { near, far, left, right, bottom, top } : null;
}
