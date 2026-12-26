import type { IAutoMovieVector2 } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

const CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const;

/**
 * A rectangle about the origin, counterclockwise, with a quarter circle at every corner.
 *
 * @param steps Sides that draw each quarter. None leaves the corners sharp.
 */
export function roundedRing(
  [a, b]: readonly [number, number],
  radius: number,
  steps: number,
): IAutoMovieVector2[] {
  if (radius > Math.min(a, b) * (1 + 1e-9))
    throw new RangeError(`Corners of ${radius} m do not fit a section of ${2 * a} m by ${2 * b} m.`);
  if (steps === 0) return CORNERS.map(([right, up]) => ({ x: right * a, y: up * b }));
  return CORNERS.flatMap(([right, up], quarter) =>
    Array.from({ length: steps + 1 }, (_, k): IAutoMovieVector2 => {
      const angle: number = (quarter + k / steps) * (Math.PI / 2);
      return {
        x: right * Math.max(0, a - radius) + radius * cosBinary64(angle),
        y: up * Math.max(0, b - radius) + radius * sinBinary64(angle),
      };
    }));
}
