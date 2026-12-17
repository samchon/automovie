import { AutoMovieCorePlanarHull } from "@automovie/core";
import type { IAutoMovieVector2 as Point } from "@automovie/interface";

import type { IGarmentRing } from "./IGarmentRing";

interface IPiece {
  readonly start: number;
  readonly length: number;
  /** Segment endpoints, or the arc centre and its first angle. */
  readonly a: Point;
  readonly b: Point;
  readonly angle: number;
  readonly arc: boolean;
}

const hullOf = AutoMovieCorePlanarHull.prepareVertices("x", "y");
const TURN: number = 2 * Math.PI;

/**
 * Bridge every concavity with the convex hull, as taut fabric does, and
 * offset it by a uniform distance. The parallel curve of a convex polygon
 * consists of translated edges and circular arcs about its corners, so its
 * perimeter is the hull's plus 2π times the offset (Steiner).
 *
 * @param points Section points in a common planar frame.
 * @param offset Outward distance in the same unit, at least zero.
 * @returns Null when the points span no area.
 */
export function garmentRing(
  points: readonly Point[],
  offset: number,
): IGarmentRing | null {
  const corners: Point[] = hullOf(points);
  const m: number = corners.length;
  if (m < 3 || !(offset >= 0)) return null;
  const normals: Point[] = corners.map((p: Point, i: number): Point => {
    const q: Point = corners[(i + 1) % m]!;
    const length: number = Math.hypot(q.x - p.x, q.y - p.y);
    // A counter-clockwise boundary has the interior on its left.
    return { x: (q.y - p.y) / length, y: (p.x - q.x) / length };
  });
  const pieces: IPiece[] = [];
  let total: number = 0;
  let hull: number = 0;
  for (const [i, p] of corners.entries()) {
    const q: Point = corners[(i + 1) % m]!;
    const n: Point = normals[i]!;
    const next: Point = normals[(i + 1) % m]!;
    const length: number = Math.hypot(q.x - p.x, q.y - p.y);
    hull += length;
    pieces.push({
      start: total,
      length,
      arc: false,
      angle: 0,
      a: { x: p.x + offset * n.x, y: p.y + offset * n.y },
      b: { x: q.x + offset * n.x, y: q.y + offset * n.y },
    });
    total += length;
    if (offset === 0) continue;
    const turn: number = Math.atan2(
      n.x * next.y - n.y * next.x,
      n.x * next.x + n.y * next.y,
    );
    pieces.push({
      start: total,
      length: offset * turn,
      arc: true,
      angle: Math.atan2(n.y, n.x),
      a: q,
      b: q,
    });
    total += offset * turn;
  }
  const evaluate = (piece: IPiece, s: number): Point => {
    if (piece.arc) {
      const angle: number = piece.angle + (s - piece.start) / offset;
      return {
        x: piece.a.x + offset * Math.cos(angle),
        y: piece.a.y + offset * Math.sin(angle),
      };
    }
    const u: number = piece.length > 0 ? (s - piece.start) / piece.length : 0;
    return {
      x: piece.a.x + u * (piece.b.x - piece.a.x),
      y: piece.a.y + u * (piece.b.y - piece.a.y),
    };
  };
  const at = (s: number): Point => {
    const r: number = ((s % total) + total) % total;
    let low: number = 0;
    let high: number = pieces.length - 1;
    while (low < high) {
      const mid: number = Math.ceil((low + high) / 2);
      if (pieces[mid]!.start <= r) low = mid;
      else high = mid - 1;
    }
    return evaluate(pieces[low]!, r);
  };
  const cross = (direction: Point, positive: boolean): number | null => {
    // Signed distance from the line, and position along it.
    const f = (p: Point): number => direction.x * p.y - direction.y * p.x;
    const along = (p: Point): boolean => (direction.x * p.x + direction.y * p.y >
      0) ===
      positive;
    for (const piece of pieces) {
      if (!piece.arc) {
        const u: number = f(piece.a);
        const v: number = f(piece.b);
        if (u === 0 && along(piece.a)) return piece.start;
        if (u * v < 0) {
          const s: number = piece.start + piece.length * u / (u - v);
          if (along(at(s))) return s;
        }
        continue;
      }
      // f(centre + offset·(cos φ, sin φ)) = f(centre) + offset·sin(φ − β)
      // with β the direction's angle.
      const beta: number = Math.atan2(direction.y, direction.x);
      const c: number = -f(piece.a) / offset;
      if (!(Math.abs(c) <= 1)) continue;
      const root: number = Math.asin(c);
      for (const phi of [beta + root, beta + Math.PI - root]) {
        const k: number = (((phi - piece.angle) % TURN) + TURN) % TURN;
        if (k <= piece.length / offset) {
          const s: number = piece.start + offset * k;
          if (along(evaluate(piece, s))) return s;
        }
      }
    }
    return null;
  };
  const between = (
    from: number,
    to: number,
    side: (p: Point) => boolean,
  ): (
    t: number,
  ) => Point => {
    const forward: number = (((to - from) % total) + total) % total;
    if (side(at(from + forward / 2)))
      return (t: number): Point => at(from + t * forward);
    const backward: number = total - forward;
    return (t: number): Point => at(from - t * backward);
  };
  return { hull, length: total, at, cross, between };
}
