import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sampleSketchStation } from "../shared-topology/sampleSketchStation";
import { betweenHumanPoints } from "./betweenHumanPoints";

type Point = AutoMovieVector3Tuple;

/** Addresses of a point on the generating rings, before contour correction. */
export interface IHumanJoinSite {
  readonly point: Point;
  readonly station: number;
  readonly share: number;
}

/** A single longitudinal generator, including both poles when present. */
export function humanSkinGenerator(part: IHumanSkinSketch, column: number): (station: number) => Point {
  const { rows } = part;
  const n = rows[0]!.length;
  const base = Math.floor(column);
  const i = (base % n + n) % n;
  const fraction = column - base;
  const at = (r: number): Point => {
    if (r < 0) return part.start!;
    if (r >= rows.length) return part.end!;
    const row = rows[r]!;
    return fraction === 0 ? row[i]! : betweenHumanPoints(row[i]!, row[(i + 1) % n]!, fraction);
  };
  return (station) => {
    const r = Math.floor(station);
    return r === station ? at(r) : betweenHumanPoints(at(r), at(r + 1), station - r);
  };
}

/** Intersect in row coordinates. Only the emitted chart uses anatomical places. */
export function humanJoinSite(
  sketch: IHumanSkinSketch, point: Point, row: number, share: number, right: boolean,
): IHumanJoinSite {
  const station = sketch.places ? sampleSketchStation(sketch.places, row) : row;
  return { point: right ? [-point[0], point[1], point[2]] : point, station, share };
}

/**
 * Intersect a directed chord with the ruled spans of two adjacent
 * sketches. The common point seeds the two charts. The full cubic
 * loft and its physical blend are evaluated by the contourer.
 *
 * The coplanarity of A+tD and B+uE+v(F+uG) is quadratic in u.
 * Keep the first crossing on the actual bounded chord, including
 * either side of a shared edge, without choosing a quad diagonal.
 */
export function intersectHumanSkinStrip(part: IHumanSkinSketch) {
  const { rows, start, end } = part;
  const n = rows[0]!.length;
  const first = start ? -1 : 0;
  const spans = rows.length - (end ? 0 : 1) - first;
  // A bilinear patch is inside the convex hull of its four corners.
  // Reject entire strips before forming any polynomial coefficients.
  const bounds = new Float64Array(6 * spans * (n + 1));
  for (let row = 0; row < spans; ++row) {
    const r = first + row;
    const strip = row * (n + 1) * 6;
    for (let axis = 0; axis < 3; ++axis) {
      bounds[strip + axis] = Infinity;
      bounds[strip + axis + 3] = -Infinity;
    }
    for (let c = 0; c < n; ++c) {
      const next = (c + 1) % n;
      const b = rows[r]?.[c] ?? start!;
      const x = rows[r]?.[next] ?? start!;
      const y = rows[r + 1]?.[c] ?? end!;
      const z = rows[r + 1]?.[next] ?? end!;
      const cell = strip + (c + 1) * 6;
      for (let axis = 0; axis < 3; ++axis) {
        const low = Math.min(b[axis]!, x[axis]!, y[axis]!, z[axis]!);
        const high = Math.max(b[axis]!, x[axis]!, y[axis]!, z[axis]!);
        bounds[cell + axis] = low;
        bounds[cell + axis + 3] = high;
        bounds[strip + axis] = Math.min(bounds[strip + axis]!, low);
        bounds[strip + axis + 3] = Math.max(bounds[strip + axis + 3]!, high);
      }
    }
  }
  return (a: Point, to: Point): (IHumanJoinSite & { readonly along: number }) | undefined => {
    const d = V.sub(to, a);
    const x0 = Math.min(a[0], to[0]), x1 = Math.max(a[0], to[0]);
    const y0 = Math.min(a[1], to[1]), y1 = Math.max(a[1], to[1]);
    const z0 = Math.min(a[2], to[2]), z1 = Math.max(a[2], to[2]);
    let best: (IHumanJoinSite & { readonly along: number }) | undefined;
    const misses = (i: number) =>
      bounds[i]! > x1 || bounds[i + 3]! < x0 || bounds[i + 1]! > y1 ||
      bounds[i + 4]! < y0 || bounds[i + 2]! > z1 || bounds[i + 5]! < z0;
    for (let strip = 0, r = first; strip < bounds.length; strip += (n + 1) * 6, ++r) {
      if (misses(strip)) continue;
      for (let c = 0; c < n; ++c) {
        if (misses(strip + (c + 1) * 6)) continue;
        const next = (c + 1) % n;
        const b = rows[r]?.[c] ?? start!;
        const y = rows[r + 1]?.[c] ?? end!;
        const e = V.sub(rows[r]?.[next] ?? start!, b);
        const f = V.sub(y, b);
        const g = V.sub(V.sub(rows[r + 1]?.[next] ?? end!, y), e);
        const h = V.sub(b, a);
        const de = V.cross(d, e);
        const dh = V.cross(d, h);
        const p = V.dot(de, g);
        const q = V.dot(dh, g) + V.dot(de, f);
        const k = V.dot(dh, f);
        const disc = q * q - 4 * p * k;
        if (disc < 0 || (p === 0 && q === 0)) continue;
        const root = p === 0 ? 0 : -0.5 * (q + (q < 0 ? -1 : 1) * Math.sqrt(disc));
        const roots = p === 0 ? [-k / q] : root === 0 ? [0] : [root / p, k / root];
        for (const u of roots) {
          if (!inside(u)) continue;
          const line = V.add(f, V.scale(g, u));
          const offset = V.add(h, V.scale(e, u));
          // Solve in the plane of largest projected area to preserve
          // shallow crossings where the two directions nearly coincide.
          const normal = V.cross(d, line);
          let axis = Math.abs(normal[0]) > Math.abs(normal[1]) ? 0 : 1;
          if (Math.abs(normal[2]) > Math.abs(normal[axis]!)) axis = 2;
          const det = normal[axis]!;
          if (det === 0) continue;
          const i = (axis + 1) % 3;
          const j = (axis + 2) % 3;
          const t = (offset[i]! * line[j]! - offset[j]! * line[i]!) / det;
          const v = (offset[i]! * d[j]! - offset[j]! * d[i]!) / det;
          if (!inside(t) || !inside(v) || (best && t >= best.along)) continue;
          const along = unit(t);
          best = {
            along, point: betweenHumanPoints(a, to, along),
            station: r + unit(v), share: ((c + unit(u)) % n) / n,
          };
        }
      }
    }
    return best;
  };
}

// Parameter roundoff at a shared edge. No tolerance in world space.
const inside = (u: number) => u >= -1e-12 && u <= 1 + 1e-12;
const unit = (u: number) => Math.max(0, Math.min(1, u));
