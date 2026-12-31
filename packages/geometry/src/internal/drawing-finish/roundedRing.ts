import type { IAutoMovieVector2 } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

const CORNERS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const;

/**
 * A rectangle about the origin, counterclockwise, with a quarter ellipse at every corner.
 *
 * @param half Its half sides. One as small as rounding leaves of nothing is a line.
 * @param wanted One circular radius bounded by the shorter half side, or a radius per axis.
 * @param steps Sides that draw each quarter. None leaves the corners sharp.
 */
export function roundedRing(
  half: readonly [number, number],
  wanted: number | readonly [number, number],
  steps: number,
): IAutoMovieVector2[] {
  if (Math.min(...half) < -1e-9 * Math.max(...half))
    throw new RangeError(`A section of ${2 * half[0]} m by ${2 * half[1]} m has no inside.`);
  const [a, b] = [Math.max(0, half[0]), Math.max(0, half[1])];
  const [rx, ry] = typeof wanted === "number"
    ? [Math.min(wanted, a, b), Math.min(wanted, a, b)] as const
    : wanted;
  if (steps === 0)
    return CORNERS.map(([right, up]) => ({ x: right * a, y: up * b }));
  return CORNERS.flatMap(([right, up], quarter) =>
    Array.from({ length: steps + 1 }, (_, k): IAutoMovieVector2 => {
      const angle: number = (quarter + k / steps) * (Math.PI / 2);
      return {
        x: right * (a - rx) + rx * cosBinary64(angle),
        y: up * (b - ry) + ry * sinBinary64(angle),
      };
    }),
  );
}
