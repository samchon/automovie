import { AutoMovieCorePlanarGeometry as Planar } from "@automovie/core";
import type { IAutoMovieVector2 } from "@automovie/interface";

/**
 * Miter join by intersecting adjacent outward offset lines.
 * Solve n·delta = width for both unit right normals. At parallel
 * tangents only a common width has a continuous finite offset.
 * Refuse topology changes instead of trimming away an authored run.
 */
export function garmentAllowance(
  loop: readonly IAutoMovieVector2[],
  widths: readonly number[],
): readonly IAutoMovieVector2[] | null {
  if (widths.every((w: number): boolean => w === 0)) return loop;
  const normals: IAutoMovieVector2[] = loop.map(
    (p: IAutoMovieVector2, i: number): IAutoMovieVector2 => {
      const q: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
      const size: number = Math.hypot(q.x - p.x, q.y - p.y);
      return { x: (q.y - p.y) / size, y: (p.x - q.x) / size };
    },
  );
  const cut: IAutoMovieVector2[] = [];
  for (const [i, p] of loop.entries()) {
    const j: number = (i + loop.length - 1) % loop.length;
    const a: IAutoMovieVector2 = normals[j]!;
    const b: IAutoMovieVector2 = normals[i]!;
    const u: number = widths[j]!;
    const v: number = widths[i]!;
    const det: number = a.x * b.y - a.y * b.x;
    const dot: number = a.x * b.x + a.y * b.y;
    if (det === 0 && (u !== v || dot <= 0)) return null;
    // Equal widths admit a bisector form stable on nearly straight runs.
    const x: number = p.x +
      (u === v ? u * (a.x + b.x) / (1 + dot) : (u * b.y - v * a.y) / det);
    const y: number = p.y +
      (u === v ? u * (a.y + b.y) / (1 + dot) : (v * a.x - u * b.x) / det);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    cut.push({ x,y });
  }
  for (const [i, p] of cut.entries()) {
    const q: IAutoMovieVector2 = cut[(i + 1) % cut.length]!;
    const n: IAutoMovieVector2 = normals[i]!;
    if (!((q.y - p.y) * n.x - (q.x - p.x) * n.y > 0)) return null;
  }
  return Planar.polygonIsSimple(cut) && Planar.polygonInside(loop, cut)
    ? cut
    : null;
}
