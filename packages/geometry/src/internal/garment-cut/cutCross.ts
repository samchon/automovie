import type { IAutoMovieVector2 } from "@automovie/interface";

import { CUT_MEET } from "./CUT_MEET";

/**
 * Shares of a segment, strictly between its ends, at which drawn lines meet it.
 * A line parallel to the segment meets it at its own points only.
 */
export function cutCross(
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
  lines: readonly (readonly IAutoMovieVector2[])[],
): number[] {
  const x: number = to.x - from.x;
  const y: number = to.y - from.y;
  const length: number = Math.hypot(x, y);
  const shares: number[] = [];
  for (const line of lines)
    for (let i: number = 1; i < line.length; ++i) {
      const a: IAutoMovieVector2 = line[i - 1]!;
      const b: IAutoMovieVector2 = line[i]!;
      const u: number = b.x - a.x;
      const v: number = b.y - a.y;
      const det: number = x * v - y * u;
      if (det === 0) continue;
      const px: number = a.x - from.x;
      const py: number = a.y - from.y;
      const share: number = (px * v - py * u) / det;
      const along: number = (px * y - py * x) / det * Math.hypot(u, v);
      if (along < -CUT_MEET || along > Math.hypot(u, v) + CUT_MEET) continue;
      if (share * length > CUT_MEET && (1 - share) * length > CUT_MEET) shares.push(share);
    }
  return shares.sort((s: number, t: number): number => s - t);
}
