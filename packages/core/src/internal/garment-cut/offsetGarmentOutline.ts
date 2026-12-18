import type { IAutoMovieVector2 } from "@automovie/interface";

import { polygonInside } from "../planar-outline/polygonInside";
import { polygonIsSimple } from "../planar-outline/polygonIsSimple";

/**
 * The cut line outside a stitch loop, or `null` when a run of it vanishes or
 * crosses another.
 *
 * Seamly2D `src/libs/vlayout/vabstractpiece.cpp`, `VAbstractPiece::EkvPoint`
 * (method only): the corner is where the lines parallel to both neighbours meet,
 * each at its own edge's width. Equal widths take the corner of Clipper2
 * `ClipperOffset::DoMiter`, which divides by one plus the cosine of the turn and
 * so holds on nearly straight runs.
 *
 * @param widths Distance from the side that starts at each point.
 */
export function offsetGarmentOutline(
  loop: readonly IAutoMovieVector2[],
  widths: readonly number[],
): readonly IAutoMovieVector2[] | null {
  if (widths.every((width) => width === 0)) return loop;
  const normals: IAutoMovieVector2[] = loop.map((p, i) => {
    const q: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
    const size: number = Math.hypot(q.x - p.x, q.y - p.y);
    return { x: (q.y - p.y) / size, y: (p.x - q.x) / size };
  });
  const cut: IAutoMovieVector2[] = [];
  for (const [i, p] of loop.entries()) {
    const j: number = (i + loop.length - 1) % loop.length;
    const a: IAutoMovieVector2 = normals[j]!;
    const b: IAutoMovieVector2 = normals[i]!;
    const u: number = widths[j]!;
    const v: number = widths[i]!;
    const sine: number = a.x * b.y - a.y * b.x;
    const cosine: number = a.x * b.x + a.y * b.y;
    const corner: IAutoMovieVector2 = u === v
      ? {
          x: p.x + u * (a.x + b.x) / (1 + cosine),
          y: p.y + u * (a.y + b.y) / (1 + cosine),
        }
      : {
          x: p.x + (u * b.y - v * a.y) / sine,
          y: p.y + (v * a.x - u * b.x) / sine,
        };
    if (!Number.isFinite(corner.x) || !Number.isFinite(corner.y)) return null;
    cut.push(corner);
  }
  for (const [i, p] of cut.entries()) {
    const q: IAutoMovieVector2 = cut[(i + 1) % cut.length]!;
    const n: IAutoMovieVector2 = normals[i]!;
    if (!((q.y - p.y) * n.x - (q.x - p.x) * n.y > 0)) return null;
  }
  return polygonIsSimple(cut) && polygonInside(loop, cut) ? cut : null;
}
