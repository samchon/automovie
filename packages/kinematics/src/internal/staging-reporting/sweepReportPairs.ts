import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ISolidUnit } from "./ISolidUnit";
import type { boundLinks } from "./boundLinks";

/**
 * Keep cross-body candidates in report order. A missing bound spans every
 * other item. Terrain extends downward, even below the box of its surface.
 * When the list outgrows the units, stream pairs instead of keeping a
 * quadratic second copy of a dense report.
 */
export function sweepReportPairs(
  units: readonly ISolidUnit[],
  moves: readonly boolean[],
  distance: ReturnType<typeof boundLinks>,
  margin: number,
): Map<number, [number, number][]> | null {
  const boxes = units.map(({ body, link }) => distance.box(body, link));
  // Prefer the axis with the greatest separation between the inner ends.
  // The choice affects work alone. A downward extension is applied below.
  let axis: "x" | "y" | "z" = "x";
  let best = -Infinity;
  for (const key of ["x", "z", "y"] as const) {
    let left = Infinity;
    let right = -Infinity;
    for (const box of boxes) {
      if (!box || box.least[key] > box.most[key] ||
          box.least[key] === Infinity || box.most[key] === -Infinity) continue;
      left = Math.min(left, box.most[key]);
      right = Math.max(right, box.least[key]);
    }
    if (right - left > best) {
      best = right - left;
      axis = key;
    }
  }
  const order = boxes.map((box, index) => {
    const { body, link } = units[index]!;
    if (!box || box.least[axis] === Infinity ||
        box.most[axis] === -Infinity || box.least[axis] > box.most[axis])
      return { index, body, low: -Infinity, high: Infinity };
    const low = axis === "y" && distance.hasTerrain(body, link) ? -Infinity : box.least[axis];
    return { index, body, low, high: box.most[axis] };
  });
  order.sort((a, b) => a.low === b.low ? a.index - b.index : a.low - b.low);
  const rows = new Map<number, [number, number][]>();
  let count = 0;
  for (let i = 0; i < order.length; ++i) {
    const a = order[i]!;
    for (let j = i + 1; j < order.length; ++j) {
      const b = order[j]!;
      const gap = b.low - a.high;
      // Use the same downward rounding as boxGap. For an overflowing
      // subtraction the larger operand alone bounds this and all later gaps.
      if (gap > margin && (gap === Infinity
        ? Math.max(b.low, -a.high)
        : AutoMovieGeometryMath.adjacentFloat64(gap, false)) > margin) break;
      if (a.body === b.body || (!moves[a.body] && !moves[b.body])) continue;
      ++count;
      if (count > units.length) return null;
      const first = Math.min(a.index, b.index);
      const second = Math.max(a.index, b.index);
      const body = units[first]!.body;
      const row = rows.get(body);
      if (row) row.push([first, second]);
      else rows.set(body, [[first, second]]);
    }
  }
  for (const row of rows.values())
    row.sort(([a, b], [c, d]) => units[b]!.body - units[d]!.body || a - c || b - d);
  return rows;
}
