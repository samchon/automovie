import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions as add,
  compareMotionKeyFractions as compare,
  divideMotionKeyFractions as divide,
  multiplyMotionKeyFractions as multiply,
  scaleMotionKeyFraction as scale,
  subtractMotionKeyFractions as subtract,
  toMotionKeyFraction as exact,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionPoint } from "../planar-region/IRegionPoint";
import { compareRegionPlaces } from "../planar-region/compareRegionPlaces";
import { regionPoint } from "../planar-region/regionPoint";
import { regionTurn } from "../planar-region/regionTurn";
import { splitRegionEdges } from "../planar-region/splitRegionEdges";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";

type Point = Readonly<Record<"x" | "y" | "z", IMotionKeyFraction>>;

/** Cut a straight support at water boundaries before testing membership on each open span. */
export function waterRouteCuts(
  body: ICompiledWaterBody,
  region: IEnvironmentRegionRecord | null,
  local: (p: IAutoMovieVector3) => IAutoMovieVector3,
): (a: IAutoMovieVector3, b: IAutoMovieVector3, includeBed?: boolean) => [Point, Point][] {
  const ring = region ? region.planOuter : body.outline;
  const corners = (outline: readonly IAutoMovieVector2[]): IRegionPoint[] =>
    outline.map(({ x, y }) => regionPoint(exact(x), exact(y)));
  let preparedOuter: IRegionPoint[] | undefined;
  let preparedHoles: IRegionPoint[][] | undefined;
  let preparedBed: IMotionKeyFraction | undefined;
  return (a, b, includeBed = true) => {
    let lo = MOTION_KEY_ZERO;
    let hi = MOTION_KEY_ONE;
    // Intersect a closed half-space with the current parameter interval.
    // The two signs are the signed distances up to the same positive scale.
    function retain(start: IMotionKeyFraction, end: IMotionKeyFraction): boolean {
      if (start.numerator >= 0n && end.numerator >= 0n) return true;
      if (start.numerator < 0n && end.numerator < 0n) return false;
      const t = divide(start, subtract(start, end));
      if (start.numerator < 0n) {
        if (compare(t, lo) > 0) lo = t;
      } else if (compare(t, hi) < 0) hi = t;
      return compare(lo, hi) <= 0;
    }
    function slab(start: number, end: number, min: number, max: number): boolean {
      if (Math.max(start, end) < min || Math.min(start, end) > max) return false;
      if (start >= min && end >= min && start <= max && end <= max) return true;
      const p = exact(start);
      const q = exact(end);
      return retain(subtract(p, exact(min)), subtract(q, exact(min))) &&
        retain(subtract(exact(max), p), subtract(exact(max), q));
    }
    function interpolate(x: number, y: number, t: IMotionKeyFraction): IMotionKeyFraction {
      if (x === y || t.numerator === 0n) return exact(x);
      if (t.numerator === t.denominator) return exact(y);
      return add(exact(x), multiply(t, subtract(exact(y), exact(x))));
    }
    function world(t: IMotionKeyFraction): Point {
      return { x: interpolate(a.x, b.x, t), y: interpolate(a.y, b.y, t), z: interpolate(a.z, b.z, t) };
    }
    if (includeBed && body.bedDepth !== null) {
      // Strict separation from the nearest rounded bed also separates
      // binary64 endpoints from the exact bed. Equality still needs clipping.
      if (Math.max(a.y, b.y) < body.restLevel - body.bedDepth) return [];
      const bed = preparedBed ??= subtract(exact(body.restLevel), exact(body.bedDepth));
      if (!retain(subtract(exact(a.y), bed), subtract(exact(b.y), bed))) return [];
    }
    if (body.unbounded) return [[world(lo), world(hi)]];
    const { min, max } = region?.bounds ?? body.bounds;
    if (region || !ring || ring.length < 3) {
      if (!slab(a.x, b.x, min.x, max.x) || !slab(a.z, b.z, min.z, max.z)) return [];
    }
    if (region && !slab(a.y, b.y, min.y, max.y)) return [];
    if (region && !(region.planOuter && region.yRange)) {
      if (!region.faces.length) return [];
      for (const face of region.faces) {
        if (face.outline.length < 3) continue;
        const origin = face.outline[0]!;
        const signed = (p: IAutoMovieVector3): IMotionKeyFraction => {
          let value = MOTION_KEY_ZERO;
          for (const axis of ["x", "y", "z"] as const)
            value = add(value, multiply(subtract(exact(p[axis]), exact(origin[axis])), exact(face.normal[axis])));
          return value;
        };
        if (!retain(signed(a), signed(b))) return [];
      }
      return [[world(lo), world(hi)]];
    }
    if (!ring || ring.length < 3) return [[world(lo), world(hi)]];
    const p = local(a);
    const q = a === b ? p : local(b);
    if (region?.yRange && !slab(p.y, q.y, region.yRange[0], region.yRange[1])) return [];
    const point = (t: IMotionKeyFraction): IRegionPoint =>
      regionPoint(interpolate(p.x, q.x, t), interpolate(p.z, q.z, t));
    const from = point(MOTION_KEY_ZERO);
    const to = point(MOTION_KEY_ONE);
    const axis = p.x === q.x ? "y" : "x";
    const extent = subtract(to[axis], from[axis]);
    const cuts = [lo, hi];
    const outer = preparedOuter ??= corners(ring);
    const holes = preparedHoles ??= ((region ? region.planHoles : body.holes) ?? []).map(corners);
    if (extent.numerator === 0n) return contains(lo) ? [[world(lo), world(hi)]] : [];
    for (const outline of [outer, ...holes]) {
      let previous = outline.at(-1)!;
      for (const next of outline) {
        if (Math.max(previous.near.x, next.near.x) < Math.min(p.x, q.x) ||
            Math.min(previous.near.x, next.near.x) > Math.max(p.x, q.x) ||
            Math.max(previous.near.y, next.near.y) < Math.min(p.z, q.z) ||
            Math.min(previous.near.y, next.near.y) > Math.max(p.z, q.z)) {
          previous = next;
          continue;
        }
        const parts = splitRegionEdges([
          { from, to, region: 0 },
          { from: previous, to: next, region: 1 },
        ]);
        for (const part of parts) {
          if (part.region !== 0 || part.to === to) continue;
          const t = divide(subtract(part.to[axis], from[axis]), extent);
          if (compare(t, lo) > 0 && compare(t, hi) < 0) cuts.push(t);
        }
        previous = next;
      }
    }
    function contains(t: IMotionKeyFraction): boolean {
      const probe = point(t);
      return side(probe, outer) >= 0 && !holes.some((hole) => side(probe, hole) > 0);
    }
    cuts.sort(compare);
    const spans: [IMotionKeyFraction, IMotionKeyFraction][] = [];
    // A closed ring owns its tangent points even if neither adjacent span
    // belongs to the water. Merge touching wet spans before evaluating waves.
    for (let i = 0; i < cuts.length; ++i) {
      const start = cuts[i]!;
      const end = cuts[i + 1] ?? start;
      if (i + 1 < cuts.length && compare(start, end) === 0) continue;
      const wet = start !== end && contains(scale(add(start, end), 1n, 2n));
      const previous = spans.at(-1);
      if (previous && compare(previous[1], start) === 0) {
        if (wet) previous[1] = end;
      } else if (wet || contains(start)) spans.push([start, wet ? end : start]);
    }
    return spans.map(([left, right]) => [world(left), world(right)]);
  };
}

function side(probe: IRegionPoint, ring: readonly IRegionPoint[]): number {
  let inside: boolean = false;
  let a = ring.at(-1)!;
  for (const b of ring) {
    const ay = compareRegionPlaces(a, probe, "y");
    const by = compareRegionPlaces(b, probe, "y");
    if (ay * by <= 0) {
      const turn = regionTurn(a, b, probe);
      if (turn === 0 && compareRegionPlaces(a, probe, "x") * compareRegionPlaces(b, probe, "x") <= 0)
        return 0;
      if ((ay > 0) !== (by > 0) && (turn > 0) === (by > 0)) inside = !inside;
    }
    a = b;
  }
  return inside ? 1 : -1;
}
