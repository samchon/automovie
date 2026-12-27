import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Shares of a segment, strictly between its ends, at which drawn lines meet it.
 * A line parallel to the segment meets it at its own points only.
 *
 * @param near Metres within which two stations share one vertex. A line and a
 *   station meet within twice that.
 */
export function cutCross(
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
  lines: readonly (readonly IAutoMovieVector2[])[],
  near: number,
): number[] {
  const x: number = to.x - from.x;
  const y: number = to.y - from.y;
  const length: number = hypotBinary64(x, y);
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
      const along: number = (px * y - py * x) / det * hypotBinary64(u, v);
      if (along < -2 * near || along > hypotBinary64(u, v) + 2 * near) continue;
      if (share * length > 2 * near && (1 -
        share) * length > 2 * near)
        shares.push(share);
    }
  return shares.sort((s: number, t: number): number => s - t);
}
