import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftApertureConstruction,
} from "@automovie/interface";

import { humanLoftApertureProject } from "./humanLoftApertureProject";

/**
 * Signed distance from a skin point to the margin, seen along `forward`.
 *
 * The point is projected like the margin; the value is its distance to the
 * projected polyline, negative when the projection lies inside it
 * (even-odd rule). A point outside the depth window, or farther than
 * `reach` mm from the outline's bounding box, is skin elsewhere on the
 * body and gets `+Infinity`. The value is continuous across the margin, so
 * its zero level between two vertices of opposite sign locates the margin
 * on the edge joining them.
 *
 * @param outline Projected margin.
 * @param p Skin point in mm.
 * @param reach Distance beyond the bounding box still measured, mm.
 */
export function humanLoftApertureSigned(
  outline: IAutoMovieHumanLoftApertureConstruction.IOutline,
  p: Readonly<AutoMovieVector3Tuple>,
  reach: number,
): number {
  const f: AutoMovieVector3Tuple = outline.forward;
  const depth: number = p[0] * f[0] + p[1] * f[1] + p[2] * f[2];
  if (depth < outline.window[0] || depth > outline.window[1]) return Infinity;
  const [u, v] = humanLoftApertureProject(outline.lateral, outline.up, p);
  const b: [number, number, number, number] = outline.box;
  if (
    u < b[0] - reach ||
    v < b[1] - reach ||
    u > b[2] + reach ||
    v > b[3] + reach
  )
    return Infinity;

  const points: [number, number][] = outline.points;
  const n: number = points.length;
  const g: IAutoMovieHumanLoftApertureConstruction.IGrid = outline.grid;

  // The even-odd ray test over the segments of the point's row band: a
  // segment the horizontal ray through `v` crosses has one end above `v`
  // and the other at or below it, so its rows contain `v`'s row; outside
  // the grid's rows no segment straddles `v`.
  let odd: boolean = false;
  const row: number = Math.floor((v - g.origin[1]) / g.size);
  if (row >= 0 && row < g.rows)
    for (const i of g.bands[row]!) {
      const a: [number, number] = points[(i + n - 1) % n]!;
      const c: [number, number] = points[i]!;
      if (
        a[1] > v !== c[1] > v &&
        u < ((c[0] - a[0]) * (v - a[1])) / (c[1] - a[1]) + a[0]
      )
        odd = !odd;
    }

  // The nearest segment, over rings of cells round the point's cell: the
  // cells outside ring r lie at least the point's distance to the square of
  // rings 0 to r away, so once the best squared distance is within that,
  // no unread segment is nearer. The same formula over a subset that holds
  // the nearest gives the full scan's value exactly.
  const cu: number = Math.min(
    g.columns - 1,
    Math.max(0, Math.floor((u - g.origin[0]) / g.size)),
  );
  const cv: number = Math.min(
    g.rows - 1,
    Math.max(0, Math.floor((v - g.origin[1]) / g.size)),
  );
  let nearest: number = Infinity;
  for (let r: number = 0; ; r++) {
    for (let w: number = cv - r; w <= cv + r; w++) {
      if (w < 0 || w >= g.rows) continue;
      const edge: boolean = w === cv - r || w === cv + r;
      for (
        let c: number = cu - r;
        c <= cu + r;
        c += edge || r === 0 ? 1 : 2 * r
      ) {
        if (c < 0 || c >= g.columns) continue;
        for (const i of g.cells[w * g.columns + c]!)
          nearest = Math.min(
            nearest,
            squared(points[(i + n - 1) % n]!, points[i]!, u, v),
          );
      }
    }
    const left: number = g.origin[0] + (cu - r) * g.size;
    const right: number = g.origin[0] + (cu + r + 1) * g.size;
    const bottom: number = g.origin[1] + (cv - r) * g.size;
    const top: number = g.origin[1] + (cv + r + 1) * g.size;
    const inside: boolean =
      u >= left && u <= right && v >= bottom && v <= top;
    const bound: number = inside
      ? Math.min(u - left, right - u, v - bottom, top - v)
      : 0;
    if (nearest <= bound * bound) break;
    if (
      cu - r <= 0 &&
      cu + r >= g.columns - 1 &&
      cv - r <= 0 &&
      cv + r >= g.rows - 1
    )
      break;
  }
  return odd ? -Math.sqrt(nearest) : Math.sqrt(nearest);
}

/**
 * Squared distance from `(u, v)` to the segment from `a` to `c`.
 */
function squared(
  a: readonly [number, number],
  c: readonly [number, number],
  u: number,
  v: number,
): number {
  const du: number = c[0] - a[0];
  const dv: number = c[1] - a[1];
  const l: number = du * du + dv * dv;
  const w: number =
    l > 0
      ? Math.min(1, Math.max(0, ((u - a[0]) * du + (v - a[1]) * dv) / l))
      : 0;
  return (a[0] + w * du - u) ** 2 + (a[1] + w * dv - v) ** 2;
}
