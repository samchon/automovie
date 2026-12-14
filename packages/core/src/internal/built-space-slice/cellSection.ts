import type { IAutoMovieConvexSpaceCell } from "@automovie/interface";

import type { ILine } from "./ILine";
import type { ISection } from "./ISection";
import { builtSpaceContainmentSlack } from "./builtSpaceContainmentSlack";

/**
 * One cell's plan half-planes at a height, or null when the cell does not reach
 * it.
 */
export function cellSection(
  cell: IAutoMovieConvexSpaceCell,
  height: number,
): ISection | null {
  const lines: ILine[] = [];
  for (const plane of cell.planes) {
    const a: number = plane.normal.x;
    const b: number = plane.normal.z;
    const e: number = plane.offset - plane.normal.y * height;
    const square: number = a * a + b * b;
    if (square === 0) {
      if (e + builtSpaceContainmentSlack < 0) return null;
      continue;
    }
    const length: number = Math.sqrt(square);
    lines.push({
      a,
      b,
      e,
      x0: (a * e) / square,
      z0: (b * e) / square,
      dx: -b / length,
      dz: a / length,
    });
  }
  return { lines };
}
