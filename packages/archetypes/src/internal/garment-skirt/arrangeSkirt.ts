import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtPlane } from "./ISkirtPlane";

/**
 * Resolve sewing strain before releasing the cloth under gravity.
 * Preserve the plane of the band. Where the initial radial clearance
 * projection overstretches it, redistribute its points along the skin
 * before fixing them. The intersection of the edge-length balls and
 * supporting half-spaces is convex. A limited sweep is only a candidate,
 * so the caller checks the actual band, winding and clearance afterwards.
 */
export function arrangeSkirt(
  p: Float64Array,
  columns: number,
  edges: readonly ISkirtEdge[],
  planes: readonly ISkirtPlane[],
  margin: number,
  stretch: number,
  sweeps: number,
  initial: boolean,
): void {
  const band: ISkirtEdge[] = [];
  const free: ISkirtEdge[] = [];
  for (const edge of edges) {
    if (edge.bend) continue;
    if (edge.a < columns && edge.b < columns) band.push(edge);
    else if (!initial) free.push(edge);
  }
  function exceeded({ a, b, rest }: ISkirtEdge): boolean {
    return Math.hypot(p[3 * a]! - p[3 * b]!, p[3 * a + 1]! - p[3 * b + 1]!,
      p[3 * a + 2]! - p[3 * b + 2]!) / rest - 1 > stretch;
  }
  function arrange(group: readonly ISkirtEdge[], fixedHeight: boolean): void {
    if (!group.some(exceeded)) return;
    for (let n: number = 0; n < sweeps; ++n) {
      for (const { a, b, rest } of group) {
        const i: number = 3 * a;
        const j: number = 3 * b;
        const x: number = p[i]! - p[j]!;
        const y: number = p[i + 1]! - p[j + 1]!;
        const z: number = p[i + 2]! - p[j + 2]!;
        const distance: number = Math.hypot(x, y, z);
        if (!distance || (fixedHeight && distance <= rest)) continue;
        const moveA: boolean = fixedHeight || a >= columns;
        const moveB: boolean = fixedHeight || b >= columns;
        const scale: number = (rest / distance - 1) / (moveA && moveB ? 2 : 1);
        if (moveA) {
          p[i]! += x * scale;
          p[i + 1]! += y * scale;
          p[i + 2]! += z * scale;
        }
        if (moveB) {
          p[j]! -= x * scale;
          p[j + 1]! -= y * scale;
          p[j + 2]! -= z * scale;
        }
      }
      for (const { x, y, z, offset, corners } of planes)
        for (const v of corners) {
          if ((v < columns) !== fixedHeight) continue;
          const i: number = 3 * v;
          const gap: number = x * p[i]! + y * p[i +
            1]! + z * p[i +
            2]! -
            offset;
          if (gap >= margin) continue;
          const push: number = (margin -
            gap) /
            (fixedHeight ? x * x + z * z : 1);
          p[i]! += x * push;
          if (!fixedHeight) p[i + 1]! += y * push;
          p[i + 2]! += z * push;
        }
      if (!group.some(exceeded)) break;
    }
  }
  arrange(band, true);
  arrange(free, false);
}
