import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";

interface IStation {
  readonly place: number;
  readonly turn: number;
  readonly at: AutoMovieVector3Tuple;
}

/**
 * Intersect the measured cheek with rays along the sloping nasal base.
 * The existing frontal search net supplies the cells. A bilinear inverse
 * seeds the solve but only a reading on the actual cheek can finish it.
 */
export function projectHumanNasalWall(
  skin: IHumanHead["at"], grid: readonly IStation[],
  origin: AutoMovieVector3Tuple, sin: number, cos: number,
  precision: number = 1,
): (left: number, out: number) => number | undefined {
  const toleranceSquared = 1e-10 * precision * precision;
  const down = (p: AutoMovieVector3Tuple) => sin * (p[2] - origin[2]) - cos * (p[1] - origin[1]);
  const ahead = (p: AutoMovieVector3Tuple) => sin * (p[1] - origin[1]) + cos * (p[2] - origin[2]);
  const node = ({ place, turn, at }: IStation) => ({ place, turn, x: at[0], y: down(at) });
  const cells: {
    a: ReturnType<typeof node>; h: number; w: number;
    left: number; right: number; low: number; high: number;
    bx: number; by: number; cx: number; cy: number; dx: number; dy: number;
  }[] = [];
  let prior: ReturnType<typeof node>[] = [];
  let row: ReturnType<typeof node>[] = [];
  for (let i = 0; i < grid.length; ++i) {
    const station = grid[i]!;
    row.push(node(station));
    if (grid[i + 1]?.place === station.place) continue;
    // The regular four-degree grid stops at 88 degrees. The last
    // partial cell reaches the physical midline, even on a narrow nose.
    const pole = skin(station.place, 90);
    row.push({ place: station.place, turn: 90, x: 0, y: down(pole) });
    for (let k = 1; k < prior.length; ++k) {
      const a = prior[k - 1]!, b = row[k - 1]!, c = prior[k]!, d = row[k]!;
      cells.push({
        a, h: b.place - a.place, w: c.turn - a.turn,
        left: Math.min(a.x, b.x, c.x, d.x), right: Math.max(a.x, b.x, c.x, d.x),
        low: Math.min(a.y, b.y, c.y, d.y), high: Math.max(a.y, b.y, c.y, d.y),
        bx: b.x - a.x, by: b.y - a.y, cx: c.x - a.x, cy: c.y - a.y,
        dx: d.x - c.x - (b.x - a.x), dy: d.y - c.y - (b.y - a.y),
      });
    }
    prior = row;
    row = [];
  }
  return (left, out) => {
    for (const cell of cells) {
      if (left < cell.left || left > cell.right || out < cell.low || out > cell.high) continue;
      const { a, bx, by, cx, cy, dx, dy, h, w } = cell;
      const ax = a.x - left, ay = a.y - out;
      // Eliminate v from A + Bu + (C + Du)v = 0. The alternate
      // denominator remains usable when one projection is stationary.
      const p = bx * dy - by * dx;
      const q = ax * dy - ay * dx + bx * cy - by * cx;
      const r = ax * cy - ay * cx;
      const disc = q * q - 4 * p * r;
      if (disc < 0) continue;
      const t = -0.5 * (q + (q < 0 ? -1 : 1) * Math.sqrt(disc));
      const roots = p === 0 ? [-r / q] : t === 0 ? [0] : [t / p, r / t];
      for (const u of roots) {
        if (!(u >= 0 && u <= 1)) continue;
        const x = cx + u * dx, y = cy + u * dy;
        const v = Math.abs(x) > Math.abs(y) ? -(ax + u * bx) / x : -(ay + u * by) / y;
        if (!(v >= 0 && v <= 1)) continue;
        // Increasing place goes up, increasing turn runs medially.
        // A reversed projection belongs to the far sheet.
        if ((bx + dx * v) * y - (by + dy * v) * x >= 0) continue;
        let place = a.place + h * u;
        let turn = a.turn + w * v;
        for (let pass = 0; pass < 5; ++pass) {
          const at = skin(place, turn);
          const ex = left - at[0], ey = out - down(at);
          if (ex * ex + ey * ey <= toleranceSquared) return ahead(at);
          const b = skin(place + 1e-5, turn);
          const c = skin(place, turn - 1e-3);
          const px = b[0] - at[0], py = down(b) - down(at);
          const tx = at[0] - c[0], ty = down(at) - down(c);
          const det = px * ty - py * tx;
          if (!(det < 0)) break;
          place += 1e-5 * (ex * ty - ey * tx) / det;
          turn += 1e-3 * (px * ey - py * ex) / det;
          if (Math.abs(place - a.place) > 2 * h || Math.abs(turn - a.turn) > 2 * w || turn > 90.00001) break;
          turn = Math.min(90, turn);
        }
      }
    }
    return undefined;
  };
}
