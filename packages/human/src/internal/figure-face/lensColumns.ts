import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IFaceColumn } from "./IFaceColumn";

/**
 * Cut an ellipse into columns that stand closer toward its ends, as equal steps of its angle do.
 *
 * The outermost columns stand half a step inside the ends, so each of them has a height.
 */
export function lensColumns(
  [x, y]: readonly [x: number, y: number],
  halfWidth: number,
  halfHeight: number,
): readonly IFaceColumn[] {
  return Array.from({ length: COLUMNS }, (_, i): IFaceColumn => {
    const angle: number = Math.PI * (1 - (i + 0.5) / COLUMNS);
    const across: number = x + halfWidth * AutoMovieGeometryMath.cos(angle);
    const up: number = halfHeight * AutoMovieGeometryMath.sin(angle);
    return { low: [across, y - up], high: [across, y + up] };
  });
}

/** Enough for an outline of 24 corners, which reads as round at the size of an eye. */
const COLUMNS: number = 12;
