import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/**
 * Create an XY outline in one wall's local metres.
 */
export function liftRectangle(
  left: number,
  bottom: number,
  right: number,
  top: number,
): IAutoMoviePlanarPoint[] {
  return [
    { x: left, y: bottom },
    { x: right, y: bottom },
    { x: right, y: top },
    { x: left, y: top },
  ];
}
