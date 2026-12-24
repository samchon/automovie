import {
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometrySpace as Space,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieFootprintRing,
  IAutoMovieVector3 as Vector,
  IAutoMovieMotionHumanWalkableFloor as WalkableFloor,
} from "@automovie/interface";

/** Plan a clearance-certified 2D path on a walkable floor, or the farthest clear prefix and blocking witness. */
export function planWalkableRoute(
  entry: Vector,
  path: readonly Vector[],
  floor: WalkableFloor,
  measure?: IWalkableRouteMeasure,
): WalkableRoutePlan {
  const y = floor.ground ?? entry.y;
  const legacy = floor as WalkableFloor & { readonly radius?: number; readonly height?: number };
  const measuredRadius = measure?.shoulderHalfWidth !== undefined && measure?.upperArmRadius !== undefined
    ? measure.shoulderHalfWidth + measure.upperArmRadius
    : undefined;
  const rawRadius = floor.clearance ?? legacy.radius ?? measuredRadius;
  const height = legacy.height ?? measure?.stature ?? Infinity;
  if (
    !(rawRadius !== undefined &&
    rawRadius > 0 &&
    Number.isFinite(rawRadius)) ||
    floor.area.outer.points.length < 3
  ) {
    const requested = path.at(-1) ?? entry;
    return {
      feasible: false,
      prefix: [],
      stop: entry,
      witness: { ...entry, y },
      requested,
      reason: "The walkable floor requires a valid boundary and measured clearance.",
    };
  }
  const radius: number = rawRadius;

  const containsArea = Space.prepareFootprintContains(floor.area);
  const obstacleRings: IAutoMovieFootprintRing[] = [];
  for (const item of floor.obstacles ?? []) {
    if (item.footprint.length < 3) continue;
    const bottom = item.bottom ?? -Infinity;
    const top = item.top ?? Infinity;
    if (!(bottom < y + height && top > y)) continue;
    obstacleRings.push(Space.footprintRing(item.footprint));
  }
  const obstacleTests = obstacleRings.map((ring) =>
    Space.prepareFootprintRingPlacement(ring),
  );
  const edges: IEdge[] = [
    ...ringEdges(floor.area.outer.points, y),
    ...floor.area.holes.flatMap((hole) => ringEdges(hole.points, y)),
    ...obstacleRings.flatMap((ring) => ringEdges(ring.points, y)),
  ];

  function nearestEdgePoint(p: Vector): { point: Vector; distance: number } {
    let bestPoint = p;
    let bestDist = Infinity;
    for (const edge of edges) {
      const q = edge.closest(p);
      const d = distXZ(p, q);
      if (d < bestDist) {
        bestDist = d;
        bestPoint = q;
      }
    }
    return { point: xz(bestPoint.x, bestPoint.z, y), distance: bestDist };
  }

  function pointClear(p: Vector): boolean {
    if (!containsArea(p.x, p.z)) return false;
    for (const test of obstacleTests)
      if (test(p.x, p.z) !== "outside") return false;
    for (const edge of edges)
      if (distXZ(p, edge.closest(p)) < radius - EPS) return false;
    return true;
  }

  function segmentClear(a: Vector, b: Vector): boolean {
    if (!pointClear(a) || !pointClear(b)) return false;
    if (distXZ(a, b) <= EPS) return true;
    for (const edge of edges)
      if (
      segmentEdgeDistanceXZ(a, b, edge) <
      radius - EPS
    )
      return false;
    return true;
  }

  // Generate clearance-offset visibility corners around outer rim, holes, and active obstacles.
  const corners: Vector[] = [];
  const offset = radius + CORNER_MARGIN;
  function addCornerCandidates(ring: readonly Vector[]): void {
    const n = ring.length;
    if (n < 3) return;
    for (let i = 0; i < n; ++i) {
      const prev = ring[(i + n - 1) % n]!;
      const curr = ring[i]!;
      const next = ring[(i + 1) % n]!;
      const e1x = curr.x - prev.x, e1z = curr.z - prev.z;
      const e2x = next.x - curr.x, e2z = next.z - curr.z;
      const l1 = Math.hypot(e1x, e1z), l2 = Math.hypot(e2x, e2z);
      if (l1 <= EPS || l2 <= EPS) continue;
      // Try both sides of each normal and their bisector; pointClear filters only valid walkable corners.
      const n1x = -e1z / l1, n1z = e1x / l1;
      const n2x = -e2z / l2, n2z = e2x / l2;
      for (const s of [1, -1]) {
        const bx = s * (n1x + n2x), bz = s * (n1z + n2z);
        const bl = Math.hypot(bx, bz);
        if (bl > EPS) {
          const halfCos = Math.max(0.25, (n1x * bx + n1z * bz) / bl * s);
          const scale = offset / halfCos;
          const c = xz(
            curr.x + (bx / bl) * scale,
            curr.z + (bz / bl) * scale,
            y,
          );
          if (pointClear(c)) corners.push(c);
        }
        for (
          const [nx, nz] of
          [
            [s * n1x, s * n1z],
            [s * n2x, s * n2z],
          ] as const
        ) {
          const c = xz(curr.x + nx * offset, curr.z + nz * offset, y);
          if (pointClear(c)) corners.push(c);
        }
      }
    }
  }
  addCornerCandidates(floor.area.outer.points);
  for (const hole of floor.area.holes) addCornerCandidates(hole.points);
  for (const ring of obstacleRings) addCornerCandidates(ring.points);

  // Deduplicate nearby candidate corners so the visibility graph stays compact.
  const uniqueCorners: Vector[] = [];
  for (const c of corners) {
    if (!uniqueCorners.some((u) => distXZ(u, c) < 1e-3)) uniqueCorners.push(c);
  }

  function approachAlongRay(from: Vector, to: Vector): Vector {
    if (!pointClear(from)) return from;
    let lo = 0, hi = 1;
    let best = from;
    for (let k = 0; k < BISECT_STEPS; ++k) {
      const mid = (lo + hi) / 2;
      const p = xz(
        from.x + (to.x - from.x) * mid,
        from.z + (to.z - from.z) * mid,
        y,
      );
      if (segmentClear(from, p)) {
        best = p;
        lo = mid;
      } else hi = mid;
    }
    return best;
  }

  function simplify(points: readonly Vector[]): Vector[] {
    if (points.length <= 2) return [...points];
    const out: Vector[] = [points[0]!];
    let i = 0;
    while (i < points.length - 1) {
      let next = i + 1;
      for (let j = points.length - 1; j > i + 1; --j) {
        if (segmentClear(points[i]!, points[j]!)) {
          next = j;
          break;
        }
      }
      out.push(points[next]!);
      i = next;
    }
    return out;
  }

  function searchLeg(
    from: Vector,
    to: Vector,
  ): { reached: boolean; path: Vector[] } {
    const canArrive = pointClear(to);
    if (canArrive && segmentClear(from, to))
      return { reached: true, path: [from, to] };
    const nodes: Vector[] = [...uniqueCorners, from, to];
    const startIdx = uniqueCorners.length;
    const goalIdx = startIdx + 1;
    const n = nodes.length;
    const g = new Float64Array(n).fill(Infinity);
    const prev = new Int32Array(n).fill(-1);
    const closed = new Uint8Array(n);
    g[startIdx] = 0;

    for (;;) {
      let current = -1;
      let bestF = Infinity;
      for (let i = 0; i < n; ++i) {
        if (closed[i] || g[i] === Infinity) continue;
        const f = g[i]! + distXZ(nodes[i]!, to);
        if (f < bestF) {
          bestF = f;
          current = i;
        }
      }
      if (current === -1) break;
      closed[current] = 1;
      if (current === goalIdx) break;
      for (let next = 0; next < n; ++next) {
        if (closed[next] || next === startIdx) continue;
        if (next === goalIdx && !canArrive) continue;
        const step = distXZ(nodes[current]!, nodes[next]!);
        const cand = g[current]! + step;
        if (cand >= g[next]!) continue;
        if (!segmentClear(nodes[current]!, nodes[next]!)) continue;
        g[next] = cand;
        prev[next] = current;
      }
    }

    function reconstruct(endIdx: number): Vector[] {
      const rev: Vector[] = [];
      for (let idx = endIdx; idx !== -1; idx = prev[idx]!)
        rev.push(nodes[idx]!);
      return rev.reverse();
    }

    if (prev[goalIdx] !== -1)
      return { reached: true, path: simplify(reconstruct(goalIdx)) };

    // Blocked: find the closest clear point to `to` reachable by a certified segment from any closed node.
    let bestStop = from;
    let bestNode = startIdx;
    let bestRem = distXZ(from, to);
    for (let i = 0; i <= startIdx; ++i) {
      if (!closed[i]) continue;
      const cand = approachAlongRay(nodes[i]!, to);
      const rem = distXZ(cand, to);
      if (rem < bestRem - EPS) {
        bestRem = rem;
        bestStop = cand;
        bestNode = i;
      }
    }
    const base = reconstruct(bestNode);
    if (distXZ(base.at(-1)!, bestStop) > EPS) base.push(bestStop);
    return { reached: false, path: simplify(base) };
  }

  let cursor = xz(entry.x, entry.z, y);
  const combined: Vector[] = [];
  for (const raw of path) {
    const goal = xz(raw.x, raw.z, y);
    if (distXZ(cursor, goal) <= EPS) continue;
    const leg = searchLeg(cursor, goal);
    if (leg.reached) {
      combined.push(...leg.path.slice(1));
      cursor = goal;
      continue;
    }
    const prefix = [...combined, ...leg.path.slice(1)];
    const stop = prefix.at(-1) ?? cursor;
    const nearest = nearestEdgePoint(stop);
    const witness = nearest.distance <= radius + 0.05
      ? nearest.point
      : nearestEdgePoint(goal).point;
    const reason = !pointClear(goal)
      ? "The requested destination is blocked by an obstacle or floor boundary."
      : "No unobstructed path connects the entry to the requested destination on the walkable floor.";
    return {
      feasible: false,
      prefix,
      stop,
      witness: V.copy(witness),
      requested: V.copy(raw),
      reason,
    };
  }
  return { feasible: true, waypoints: combined };
}

interface IWalkableRouteMeasure {
  readonly shoulderHalfWidth?: number;
  readonly upperArmRadius?: number;
  readonly stature?: number;
}

type WalkableRoutePlan =
  | { readonly feasible: true; readonly waypoints: readonly Vector[] }
  | {
    readonly feasible: false;
    readonly prefix: readonly Vector[];
    readonly stop: Vector;
    readonly witness: Vector;
    readonly requested: Vector;
    readonly reason: string;
  };

interface IEdge {
  readonly a: Vector;
  readonly b: Vector;
  readonly closest: (p: Vector) => Vector;
}
const EPS = 1e-6;
const CORNER_MARGIN = 1e-3;

const BISECT_STEPS = 36;

function xz(x: number, z: number, y: number): Vector {
  return { x, y, z };
}

function distXZ(a: Vector, b: Vector): number {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

function cross2(ax: number, az: number, bx: number, bz: number): number {
  return ax * bz - az * bx;
}

function segmentsIntersectXZ(
  a: Vector,
  b: Vector,
  c: Vector,
  d: Vector,
): boolean {
  const abx = b.x - a.x, abz = b.z - a.z;
  const cdx = d.x - c.x, cdz = d.z - c.z;
  const o1 = cross2(abx, abz, c.x - a.x, c.z - a.z);
  const o2 = cross2(abx, abz, d.x - a.x, d.z - a.z);
  const o3 = cross2(cdx, cdz, a.x - c.x, a.z - c.z);
  const o4 = cross2(cdx, cdz, b.x - c.x, b.z - c.z);
  if (
    (o1 > 0 && o2 < 0 ||
    o1 < 0 && o2 > 0) &&
    (o3 > 0 && o4 < 0 ||
    o3 < 0 && o4 > 0)
  )
    return true;
  const on = (p: Vector, q: Vector, r: Vector) =>
    Math.min(p.x, r.x) - EPS <= q.x && q.x <= Math.max(p.x, r.x) + EPS &&
    Math.min(p.z, r.z) - EPS <= q.z && q.z <= Math.max(p.z, r.z) + EPS;
  if (Math.abs(o1) <= EPS && on(a, c, b)) return true;
  if (Math.abs(o2) <= EPS && on(a, d, b)) return true;
  if (Math.abs(o3) <= EPS && on(c, a, d)) return true;
  if (Math.abs(o4) <= EPS && on(c, b, d)) return true;
  return false;
}

function segmentEdgeDistanceXZ(a: Vector, b: Vector, edge: IEdge): number {
  if (segmentsIntersectXZ(a, b, edge.a, edge.b)) return 0;
  const ab = Geometry.prepareClosestPointOnSegmentXZ(a, b);
  return Math.min(
    distXZ(a, edge.closest(a)),
    distXZ(b, edge.closest(b)),
    distXZ(edge.a, ab(edge.a)),
    distXZ(edge.b, ab(edge.b)),
  );
}

function ringEdges(points: readonly Vector[], y: number): IEdge[] {
  const out: IEdge[] = [];
  for (let i = 0; i < points.length; ++i) {
    const p = points[i]!, q = points[(i + 1) % points.length]!;
    if (distXZ(p, q) <= EPS) continue;
    const a = xz(p.x, p.z, y), b = xz(q.x, q.z, y);
    out.push({ a, b, closest: Geometry.prepareClosestPointOnSegmentXZ(a, b) });
  }
  return out;
}
