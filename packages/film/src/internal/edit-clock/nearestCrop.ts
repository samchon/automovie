import type { IAutoMovieDeliveryCrop } from "@automovie/interface";

/** A window inside the picture. A valid one is returned itself, and one without an area is null. */
export function nearestCrop(
  crop: IAutoMovieDeliveryCrop,
): IAutoMovieDeliveryCrop | null {
  const left: number = Math.max(0, crop.left);
  const top: number = Math.max(0, crop.top);
  const right: number = Math.min(1, crop.right);
  const bottom: number = Math.min(1, crop.bottom);
  if (!(left < right && top < bottom)) return null;
  return left === crop.left && top === crop.top && right === crop.right && bottom === crop.bottom
    ? crop
    : { left, top, right, bottom };
}
