import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanObstacleSolid } from "./IHumanObstacleSolid";

/**
 * The share of a path at which a body of the given breadth, centred on it,
 * first meets a convex footprint, or null when it passes it.
 *
 * The body sweeps the band within half its breadth of the path. In the path's
 * frame (along it, and across it), the footprint's part inside that band is
 * the footprint clipped to the band, each edge cut where it crosses the band's
 * sides as Box2D clips an incident edge to a reference edge's side planes
 * (`erincatto/box2d` commit `8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3`, MIT,
 * `src/manifold.c`, `b2ClipSegments`). The body meets the footprint first
 * where that part's least reach along the path lies, the path's start when it
 * already overlaps it. A path of no length has no across: it meets the
 * footprint when its point lies inside it.
 */
export function prepareHumanObstacleEntry(
  footprint: readonly IAutoMovieVector3[],
  breadth: number,
): IHumanObstacleSolid["enters"] {
  const half: number = breadth / 2;
  return (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ): number | null => {
    const length: number = Math.hypot(dx, dz);
    if (length === 0) return contains(footprint, from) ? 0 : null;
    // The corners in the path's frame: u along it from its start, v across.
    const ux: number = dx / length;
    const uz: number = dz / length;
    const along: number[] = [];
    const across: number[] = [];
    for (const p of footprint) {
      const x: number = p.x - from.x;
      const z: number = p.z - from.z;
      along.push(x * ux + z * uz);
      across.push(z * ux - x * uz);
    }
    let low: number = Infinity;
    let high: number = -Infinity;
    const reach = (u: number): void => {
      low = Math.min(low, u);
      high = Math.max(high, u);
    };
    for (let i: number = 0; i < footprint.length; i++) {
      const j: number = (i + 1) % footprint.length;
      const ui: number = along[i]!;
      const vi: number = across[i]!;
      if (Math.abs(vi) <= half) reach(ui);
      const uj: number = along[j]!;
      const vj: number = across[j]!;
      for (const side of [-half, half])
        if ((vi - side) * (vj - side) < 0)
          reach(ui + ((uj - ui) * (side - vi)) / (vj - vi));
    }
    if (high < 0 || low > length) return null;
    return Math.max(low, 0) / length;
  };
}

/** Whether a convex footprint holds a level point, its edges included. */
function contains(
  footprint: readonly IAutoMovieVector3[],
  point: IAutoMovieVector3,
): boolean {
  let sign: number = 0;
  for (let i: number = 0; i < footprint.length; i++) {
    const p: IAutoMovieVector3 = footprint[i]!;
    const q: IAutoMovieVector3 = footprint[(i + 1) % footprint.length]!;
    const turn: number =
      (q.x - p.x) * (point.z - p.z) - (q.z - p.z) * (point.x - p.x);
    if (turn === 0) continue;
    if (sign === 0) sign = Math.sign(turn);
    else if (Math.sign(turn) !== sign) return false;
  }
  return true;
}
