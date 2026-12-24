import type { ISwingBounds } from "./ISwingBounds";

/** Both half axes of the ellipse in whose quarter a swing lies, degrees. */
export function swingHalf(
  { x: first, y: second }: ISwingBounds,
  x: number,
  y: number,
): readonly [number, number] {
  return [
    x >= 0 ? first.most : -first.least,
    y >= 0 ? second.most : -second.least,
  ];
}
