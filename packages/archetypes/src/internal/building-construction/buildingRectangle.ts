import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/**
 * Store the corners of a rectangular face in its local plane.
 */
export function buildingRectangle(
  x: number,
  y: number,
  width: number,
  height: number,
): IAutoMoviePlanarPoint[] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
}
