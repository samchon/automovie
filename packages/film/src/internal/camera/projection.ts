import type { IAutoMovieFilmView } from "@automovie/interface";

// OpenUSD ab07024aeea8 pxr/base/gf/camera.cpp:309–337.
export function projection(lens: IAutoMovieFilmView["lens"]): IAutoMovieFilmView.IProjection | null {
  const { near, far, focalLength, sensorWidth, sensorHeight, shiftX, shiftY } = lens;
  if (!(near > 0 && far > near && focalLength > 0 && sensorWidth > 0 && sensorHeight > 0)) return null;
  const left: number = (shiftX - sensorWidth / 2) / focalLength * near;
  const right: number = (shiftX + sensorWidth / 2) / focalLength * near;
  const bottom: number = (shiftY - sensorHeight / 2) / focalLength * near;
  const top: number = (shiftY + sensorHeight / 2) / focalLength * near;
  return left < right && bottom < top && [left, right, bottom, top, far].every(Number.isFinite)
    ? { near, far, left, right, bottom, top } : null;
}
