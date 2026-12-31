import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSite } from "./IHumanJoinSite";
import { betweenHumanPoints } from "./betweenHumanPoints";

type Point = AutoMovieVector3Tuple;

/**
 * Intersect a directed chord with the ruled spans of two adjacent
 * sketches. The common point seeds the two charts. The full cubic
 * loft and its physical blend are evaluated by the contourer.
 *
 * The coplanarity of A+tD and B+uE+v(F+uG) is quadratic in u.
 * Keep the first crossing on the actual bounded chord, including
 * either side of a shared edge, without choosing a quad diagonal.
 * An entrance or exit requires a transverse crossing of that sense.
 */
export function intersectHumanSkinStrip(part: IHumanSkinSketch, crossing?: "entry" | "exit") {
  const { rows, start, end } = part;
  const n = rows[0]!.length;
  // The wing runs from back to front and the lobule from top to
  // bottom. Derive each chart's winding from its own closing fan.
  const orientation = crossing
    ? (start && fanOrientation(start, rows[0]!)) || (end && -fanOrientation(end, rows.at(-1)!))
    : undefined;
  const sense = orientation ? orientation * (crossing === "entry" ? -1 : 1) : 0;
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
    const d = AutoMovieGeometrySolidVector.sub(to, a);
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
        // At the pole every value of u denotes the same point. The
        // ruled equation then has a multiple root even when the ray
        // crosses the fan transversely. Solve in its two radial edges.
        if (r < 0 || r + 1 === rows.length) {
          const pole = r < 0 ? start! : end!;
          const ring = rows[r < 0 ? 0 : r]!;
          const first = AutoMovieGeometrySolidVector.sub(ring[c]!, pole);
          const second = AutoMovieGeometrySolidVector.sub(ring[next]!, pole);
          const normal = AutoMovieGeometrySolidVector.cross(first, second);
          const det = AutoMovieGeometrySolidVector.dot(d, normal);
          // Increasing station leaves the first pole and approaches
          // the last. The cross derivative reverses between the two.
          if (det === 0 || (sense && sense * (r < 0 ? -det : det) <= 0)) continue;
          const offset = AutoMovieGeometrySolidVector.sub(pole, a);
          const t = AutoMovieGeometrySolidVector.dot(offset, normal) / det;
          if (!inside(t) || (best && unit(t) >= best.along)) continue;
          const across = AutoMovieGeometrySolidVector.cross(d, offset);
          const left = -AutoMovieGeometrySolidVector.dot(across, second) / det;
          const right = AutoMovieGeometrySolidVector.dot(across, first) / det;
          const radius = left + right;
          if (!inside(left) || !inside(right) || !inside(radius)) continue;
          const along = unit(t);
          const fraction = radius > 0 ? unit(right / radius) : 0;
          best = {
            along, point: betweenHumanPoints(a, to, along),
            station: r < 0 ? unit(radius) - 1 : r + 1 - unit(radius),
            share: ((c + fraction) % n) / n,
          };
          continue;
        }
        const b = rows[r]![c]!;
        const y = rows[r + 1]![c]!;
        const e = AutoMovieGeometrySolidVector.sub(rows[r]![next]!, b);
        const f = AutoMovieGeometrySolidVector.sub(y, b);
        const g = AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.sub(rows[r + 1]![next]!, y), e);
        const h = AutoMovieGeometrySolidVector.sub(b, a);
        const de = AutoMovieGeometrySolidVector.cross(d, e);
        const dh = AutoMovieGeometrySolidVector.cross(d, h);
        const p = AutoMovieGeometrySolidVector.dot(de, g);
        const q = AutoMovieGeometrySolidVector.dot(dh, g) + AutoMovieGeometrySolidVector.dot(de, f);
        const k = AutoMovieGeometrySolidVector.dot(dh, f);
        const disc = q * q - 4 * p * k;
        if (disc < 0 || (p === 0 && q === 0)) continue;
        const root = p === 0 ? 0 : -0.5 * (q + (q < 0 ? -1 : 1) * Math.sqrt(disc));
        const roots = p === 0 ? [-k / q] : root === 0 ? [0] : [root / p, k / root];
        for (const u of roots) {
          if (!inside(u)) continue;
          // At an intersection the derivative of the coplanarity
          // polynomial equals D dot ((E + vG) cross (F + uG)).
          // A double root touches a wall without changing material.
          if (sense && (disc === 0 || sense * (2 * p * u + q) <= 0)) continue;
          const line = AutoMovieGeometrySolidVector.add(f, AutoMovieGeometrySolidVector.scale(g, u));
          const offset = AutoMovieGeometrySolidVector.add(h, AutoMovieGeometrySolidVector.scale(e, u));
          // Solve in the plane of largest projected area to preserve
          // shallow crossings where the two directions nearly coincide.
          const normal = AutoMovieGeometrySolidVector.cross(d, line);
          let axis = Math.abs(normal[0]) > Math.abs(normal[1]) ? 0 : 1;
          if (Math.abs(normal[2]) > Math.abs(normal[axis]!)) axis = 2;
          const det = normal[axis]!;
          if (det === 0) continue;
          const i = (axis + 1) % 3;
          const j = (axis + 2) % 3;
          const t = (offset[i]! * line[j]! - offset[j]! * line[i]!) / det;
          const v = (offset[i]! * d[j]! - offset[j]! * d[i]!) / det;
          if (!inside(t) || !inside(v)) continue;
          const along = unit(t);
          if (best && along >= best.along) continue;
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

/** Sign of the first ring's area vector along the incoming loft axis. */
function fanOrientation(pole: Point, ring: readonly Point[]): number {
  let area: Point = [0, 0, 0];
  let axis: Point = [0, 0, 0];
  let previous = AutoMovieGeometrySolidVector.sub(ring.at(-1)!, pole);
  for (const point of ring) {
    const next = AutoMovieGeometrySolidVector.sub(point, pole);
    axis = AutoMovieGeometrySolidVector.add(axis, next);
    area = AutoMovieGeometrySolidVector.add(area, AutoMovieGeometrySolidVector.cross(previous, next));
    previous = next;
  }
  return Math.sign(AutoMovieGeometrySolidVector.dot(area, axis));
}

// Parameter roundoff at a shared edge. No tolerance in world space.
const inside = (u: number) => u >= -1e-12 && u <= 1 + 1e-12;
const unit = (u: number) => Math.max(0, Math.min(1, u));
