import { polynomialUnitRoots } from "../exact-polynomials/polynomialUnitRoots";

type Point = readonly [number, number, number];
type TimeInterval = readonly [number, number];

/** Cross-product norm below which CTCD.cpp treats two edge directions as parallel. */
const PARALLEL_CROSS: number = 1e-8;

/**
 * Earliest time at which a moving point and triangle reach the given distance.
 *
 * Port of Codim-IPC 9c6cbe3a (Apache-2.0), `Library/Math/Distance/EVCTCD/CTCD.cpp`,
 * `CTCD::vertexFaceCTCD`, `vertexEdgeCTCD` and `vertexVertexCTCD`. The source's
 * vertex-face polynomial covers the triangle's interior; the three edge and
 * three vertex checks cover its boundary, so every closest point of the
 * triangle is tested. A null result means no feature reaches the distance.
 */
export function garmentPointTriangleTime(
  start: Float64Array,
  end: Float64Array,
  minDistance: number,
): number | null {
  const q0 = readPoint(start, 0);
  const q1 = readPoint(start, 1);
  const q2 = readPoint(start, 2);
  const q3 = readPoint(start, 3);
  const v0 = readPoint(end, 0);
  const v1 = readPoint(end, 1);
  const v2 = readPoint(end, 2);
  const v3 = readPoint(end, 3);
  let earliest: number | null = garmentVertexFaceTime(start, end, minDistance);
  const edges: readonly (readonly [Point, Point, Point, Point])[] = [
    [q1, q2, v1, v2],
    [q2, q3, v2, v3],
    [q3, q1, v3, v1],
  ];
  for (const [first, second, firstEnd, secondEnd] of edges) {
    const time: number | null = vertexEdgeTime(
      q0,
      first,
      second,
      v0,
      firstEnd,
      secondEnd,
      minDistance,
    );
    earliest = earlier(earliest, time);
  }
  const corners: readonly (readonly [Point, Point])[] = [
    [q1, v1],
    [q2, v2],
    [q3, v3],
  ];
  for (const [corner, cornerEnd] of corners)
    earliest = earlier(earliest, vertexVertexTime(q0, corner, v0, cornerEnd, minDistance));
  return earliest;
}

/**
 * Earliest time at which two moving edges reach the given distance.
 *
 * Port of Codim-IPC 9c6cbe3a (Apache-2.0), `Library/Math/Distance/EVCTCD/CTCD.cpp`,
 * `CTCD::edgeEdgeCTCD`, `vertexEdgeCTCD` and `vertexVertexCTCD`. The source's
 * edge-edge polynomial covers interior pairs; the four endpoint-edge and four
 * endpoint-vertex checks cover every closest point of both segments. A null
 * result means no feature reaches the distance.
 */
export function garmentEdgeEdgeTime(
  start: Float64Array,
  end: Float64Array,
  minDistance: number,
): number | null {
  const q0 = readPoint(start, 0);
  const p0 = readPoint(start, 1);
  const q1 = readPoint(start, 2);
  const p1 = readPoint(start, 3);
  const vq0 = readPoint(end, 0);
  const vp0 = readPoint(end, 1);
  const vq1 = readPoint(end, 2);
  const vp1 = readPoint(end, 3);
  let earliest: number | null = edgeEdgeInteriorTime(q0, p0, q1, p1, vq0, vp0, vq1, vp1, minDistance);
  const endpoints: readonly (readonly [Point, Point, Point, Point, Point, Point])[] = [
    [q0, q1, p1, vq0, vq1, vp1],
    [p0, q1, p1, vp0, vq1, vp1],
    [q1, q0, p0, vq1, vq0, vp0],
    [p1, q0, p0, vp1, vq0, vp0],
  ];
  for (const [point, edge0, edge1, pointEnd, edge0End, edge1End] of endpoints)
    earliest = earlier(
      earliest,
      vertexEdgeTime(point, edge0, edge1, pointEnd, edge0End, edge1End, minDistance),
    );
  const corners: readonly (readonly [Point, Point, Point, Point])[] = [
    [q0, q1, vq0, vq1],
    [q0, p1, vq0, vp1],
    [p0, q1, vp0, vq1],
    [p0, p1, vp0, vp1],
  ];
  for (const [first, second, firstEnd, secondEnd] of corners)
    earliest = earlier(
      earliest,
      vertexVertexTime(first, second, firstEnd, secondEnd, minDistance),
    );
  return earliest;
}

function earlier(current: number | null, candidate: number | null): number | null {
  if (candidate === null) return current;
  return current === null ? candidate : Math.min(current, candidate);
}

function garmentVertexFaceTime(
  start: Float64Array,
  end: Float64Array,
  minDistance: number,
): number | null {
  const q0 = readPoint(start, 0);
  const q1 = readPoint(start, 1);
  const q2 = readPoint(start, 2);
  const q3 = readPoint(start, 3);
  const v0 = subtract(readPoint(end, 0), q0);
  const v1 = subtract(readPoint(end, 1), q1);
  const v2 = subtract(readPoint(end, 2), q2);
  const v3 = subtract(readPoint(end, 3), q3);
  const speed: number = Math.max(
    length(subtract(v0, v1)),
    length(subtract(v0, v2)),
    length(subtract(v0, v3)),
  );
  // Skip added to CTCD: the same source's additive CCD bounds the distance's
  // fall by the displacement (Codim-IPC 9c6cbe3a, `Math/Distance/CCD.h:290-297`,
  // `maxDispMag = |dp| + max |dt|` about the mean motion). Here a point of the
  // triangle moves as a convex combination of its corners, so the distance
  // falls by at most the largest relative travel of the point against a
  // corner, which never exceeds that sum; a pair farther than `minDistance`
  // plus that travel cannot reach it.
  if (pointTriangleDistance(q0, q1, q2, q3) > minDistance + speed) return null;
  const e1: TimeInterval[] = [];
  sidePoly3D(
    subtract(q0, q1),
    subtract(v0, v1),
    subtract(q3, q1),
    subtract(v3, v1),
    subtract(q2, q1),
    subtract(v2, v1),
    e1,
  );
  if (e1.length === 0) return null;
  const e2: TimeInterval[] = [];
  sidePoly3D(
    subtract(q0, q2),
    subtract(v0, v2),
    subtract(q1, q2),
    subtract(v1, v2),
    subtract(q3, q2),
    subtract(v3, v2),
    e2,
  );
  if (e2.length === 0) return null;
  const e3: TimeInterval[] = [];
  sidePoly3D(
    subtract(q0, q3),
    subtract(v0, v3),
    subtract(q2, q3),
    subtract(v2, v3),
    subtract(q1, q3),
    subtract(v1, v3),
    e3,
  );
  if (e3.length === 0) return null;
  const coplane: TimeInterval[] = [];
  distancePoly3D(
    subtract(q0, q1),
    subtract(q2, q1),
    subtract(q3, q1),
    subtract(v0, v1),
    subtract(v2, v1),
    subtract(v3, v1),
    minDistance * minDistance,
    coplane,
  );
  if (coplane.length === 0) return null;

  let earliest: number = Infinity;
  let collides: boolean = false;
  for (const coplanar of coplane)
    for (const first of e1)
      for (const second of e2)
        for (const third of e3) {
          const meeting: readonly TimeInterval[] = [coplanar, first, second, third];
          const overlap: TimeInterval | null = intersectIntervals(meeting);
          if (overlap === null) continue;
          earliest = Math.min(earliest, overlap[0]);
          collides = true;
        }
  return collides ? earliest : null;
}

function edgeEdgeInteriorTime(
  q0: Point,
  p0: Point,
  q1: Point,
  p1: Point,
  q0End: Point,
  p0End: Point,
  q1End: Point,
  p1End: Point,
  minDistance: number,
): number | null {
  const vq0 = subtract(q0End, q0);
  const vp0 = subtract(p0End, p0);
  const vq1 = subtract(q1End, q1);
  const vp1 = subtract(p1End, p1);
  const raw: TimeInterval[] = [];
  distancePoly3D(
    subtract(p0, p1),
    subtract(p0, q0),
    subtract(p1, q1),
    subtract(vp0, vp1),
    subtract(vp0, vq0),
    subtract(vp1, vq1),
    minDistance * minDistance,
    raw,
  );
  if (raw.length === 0) return null;
  // CTCD.cpp:276-294 sorts each raw interval by the edge directions at its
  // midpoint: nearly parallel ones only veto overlapping hits, because their
  // barycentric conditions degenerate. The endpoint checks above them find
  // the parallel contacts.
  const coplane: TimeInterval[] = [];
  const parallel: TimeInterval[] = [];
  for (const interval of raw) {
    const middle: number = (interval[0] + interval[1]) / 2;
    const first: Point = add(subtract(q0, p0), scale(subtract(vq0, vp0), middle));
    const second: Point = add(subtract(q1, p1), scale(subtract(vq1, vp1), middle));
    (length(cross(first, second)) < PARALLEL_CROSS ? parallel : coplane).push(interval);
  }
  if (coplane.length === 0) return null;
  let earliest: number | null = null;
  const a0: TimeInterval[] = [];
  const a1: TimeInterval[] = [];
  const b0: TimeInterval[] = [];
  const b1: TimeInterval[] = [];
  const x10 = subtract(p1, q1);
  const v10 = subtract(vp1, vq1);
  barycentricPoly3D(
    x10,
    subtract(p0, q0),
    subtract(q0, q1),
    v10,
    subtract(vp0, vq0),
    subtract(vq0, vq1),
    a0,
  );
  if (a0.length === 0) return null;
  barycentricPoly3D(
    x10,
    subtract(q0, p0),
    subtract(p0, q1),
    v10,
    subtract(vq0, vp0),
    subtract(vp0, vq1),
    a1,
  );
  if (a1.length === 0) return null;
  const x20 = subtract(p1, q1);
  const v20 = subtract(vp1, vq1);
  const x30 = subtract(q1, q0);
  const v30 = subtract(vq1, vq0);
  const x00 = subtract(p0, q0);
  const v00 = subtract(vp0, vq0);
  barycentricPoly3D(x00, x20, x30, v00, v20, v30, b0);
  if (b0.length === 0) return null;
  barycentricPoly3D(
    x00,
    subtract(q1, p1),
    subtract(p1, q0),
    v00,
    subtract(vq1, vp1),
    subtract(vp1, vq0),
    b1,
  );
  if (b1.length === 0) return null;
  for (const coplanar of coplane)
    for (const first of a0)
      for (const second of a1)
        for (const third of b0)
          for (const fourth of b1) {
            const overlap: TimeInterval | null = intersectIntervals([
              coplanar,
              first,
              second,
              third,
              fourth,
            ]);
            if (overlap === null) continue;
            // CTCD.cpp:351-360: a hit that overlaps a parallel interval is skipped.
            if (parallel.some((interval) => overlaps(interval, overlap))) continue;
            earliest = earliest === null ? overlap[0] : Math.min(earliest, overlap[0]);
          }
  return earliest;
}

function vertexVertexTime(
  firstStart: Point,
  secondStart: Point,
  firstEnd: Point,
  secondEnd: Point,
  minDistance: number,
): number | null {
  const v1 = subtract(firstEnd, firstStart);
  const v2 = subtract(secondEnd, secondStart);
  const relative = subtract(v1, v2);
  // Skip added to CTCD after the additive CCD's displacement bound
  // (`CCD.h:290-297`): the distance falls by at most the relative travel.
  if (length(subtract(firstStart, secondStart)) > minDistance + length(relative))
    return null;
  const a: number =
    dot(v1, v1) + dot(v2, v2) - 2 * dot(v1, v2);
  const b: number = 2 * (
    dot(v1, firstStart) - dot(v2, firstStart) -
    dot(v1, secondStart) + dot(v2, secondStart)
  );
  const c: number =
    dot(firstStart, firstStart) + dot(secondStart, secondStart) -
    2 * dot(firstStart, secondStart) - minDistance * minDistance;
  const intervals: TimeInterval[] = [];
  findIntervals([a, b, c], 2, false, intervals);
  let earliest: number | null = null;
  for (const [lower] of intervals)
    earliest = earliest === null ? lower : Math.min(earliest, lower);
  return earliest;
}

function vertexEdgeTime(
  q0start: Point,
  q1start: Point,
  q2start: Point,
  q0end: Point,
  q1end: Point,
  q2end: Point,
  minDistance: number,
): number | null {
  const v0 = subtract(q0end, q0start);
  const v1 = subtract(q1end, q1start);
  const v2 = subtract(q2end, q2start);
  const ab = subtract(q2start, q1start);
  const ac = subtract(q0start, q1start);
  const cb = subtract(q2start, q0start);
  const vab = subtract(v2, v1);
  const vac = subtract(v0, v1);
  const vcb = subtract(v2, v0);
  const speed: number = Math.max(length(vac), length(subtract(v0, v2)));
  // Skip added to CTCD after the additive CCD's displacement bound
  // (`CCD.h:290-297`), bounded as for the triangle by the edge's ends.
  if (pointSegmentDistance(q0start, q1start, q2start) > minDistance + speed) return null;
  const e1: TimeInterval[] = [];
  findIntervals(
    [dot(vab, vac), dot(ac, vab) + dot(ab, vac), dot(ab, ac)],
    2,
    true,
    e1,
  );
  if (e1.length === 0) return null;
  const e2: TimeInterval[] = [];
  findIntervals(
    [dot(vab, vcb), dot(cb, vab) + dot(ab, vcb), dot(ab, cb)],
    2,
    true,
    e2,
  );
  if (e2.length === 0) return null;
  const A: number = dot(ab, ab);
  const B: number = 2 * dot(ab, vab);
  const C: number = dot(vab, vab);
  const D: number = dot(ac, ac);
  const E: number = 2 * dot(ac, vac);
  const F: number = dot(vac, vac);
  const G: number = dot(ac, ab);
  const H: number = dot(vab, ac) + dot(vac, ab);
  const I: number = dot(vab, vac);
  const minD: number = minDistance * minDistance;
  const colin: TimeInterval[] = [];
  findIntervals(
    [
      C * F - I * I,
      B * F + C * E - 2 * H * I,
      B * E + A * F + C * D - H * H - 2 * G * I - minD * C,
      B * D + A * E - 2 * G * H - minD * B,
      A * D - G * G - minD * A,
    ],
    4,
    false,
    colin,
  );
  if (colin.length === 0) return null;
  let earliest: number = Infinity;
  let collides: boolean = false;
  for (const line of colin)
    for (const first of e1)
      for (const second of e2) {
        const overlap: TimeInterval | null = intersectIntervals([line, first, second]);
        if (overlap === null) continue;
        earliest = Math.min(earliest, overlap[0]);
        collides = true;
      }
  return collides ? earliest : null;
}

function barycentricPoly3D(
  x10: Point,
  x20: Point,
  x30: Point,
  v10: Point,
  v20: Point,
  v30: Point,
  result: TimeInterval[],
): void {
  const A: number = dot(x10, x10);
  const B: number = 2 * dot(x10, v10);
  const C: number = dot(v10, v10);
  const D: number = dot(x20, x10);
  const E: number = dot(x20, v10) + dot(v20, x10);
  const F: number = dot(v20, v10);
  const G: number = dot(x30, x20);
  const H: number = dot(x30, v20) + dot(v30, x20);
  const I: number = dot(v30, v20);
  const J: number = dot(x30, x10);
  const K: number = dot(x30, v10) + dot(v30, x10);
  const L: number = dot(v30, v10);
  findIntervals(
    [
      F * L - C * I,
      F * K + E * L - C * H - B * I,
      F * J + D * L + E * K - C * G - A * I - B * H,
      D * K + E * J - A * H - B * G,
      D * J - A * G,
    ],
    4,
    true,
    result,
  );
}

/**
 * Times at which a point lies on the triangle's side of one of its edges.
 *
 * CTCD.cpp:402-431 tests `p.((axb)xb)` >= 0, with `p` the point and `a`, `b`
 * two edges from one corner, all moving linearly. Its `planePoly3D` carries
 * the normal `a x b` as `a0 x b0 + t (va x vb)`, which drops the normal's
 * linear term `t (a0 x vb + va x b0)` and puts its quadratic term in its
 * place. A step that turns the triangle then misjudges the side, so the
 * point can pass the offset over the triangle's interior unseen. This
 * expands the same product with the whole normal, a quartic in time.
 */
function sidePoly3D(
  x10: Point,
  v10: Point,
  xa: Point,
  va: Point,
  xb: Point,
  vb: Point,
  result: TimeInterval[],
): void {
  const point: readonly Point[] = [x10, v10];
  const normal: readonly Point[] = [
    cross(xa, xb),
    add(cross(xa, vb), cross(va, xb)),
    cross(va, vb),
  ];
  const edge: readonly Point[] = [xa, va];
  const ascending: number[] = [0, 0, 0, 0, 0];
  for (let i: number = 0; i < 2; ++i)
    for (let j: number = 0; j < 3; ++j)
      for (let k: number = 0; k < 2; ++k)
        ascending[i + j + k]! += dot(point[i]!, cross(normal[j]!, edge[k]!));
  findIntervals(ascending.reverse(), 4, true, result);
}

function distancePoly3D(
  x10: Point,
  x20: Point,
  x30: Point,
  v10: Point,
  v20: Point,
  v30: Point,
  minDSquared: number,
  result: TimeInterval[],
): void {
  const A: number = dot(v10, cross(v20, v30));
  const B: number =
    dot(x10, cross(v20, v30)) + dot(v10, cross(x20, v30)) + dot(v10, cross(v20, x30));
  const C: number =
    dot(x10, cross(x20, v30)) + dot(x10, cross(v20, x30)) + dot(v10, cross(x20, x30));
  const D: number = dot(x10, cross(x20, x30));
  const E: Point = cross(x20, x30);
  const F: Point = add(cross(x20, v30), cross(v20, x30));
  const G: Point = cross(v20, v30);
  findIntervals(
    [
      A * A,
      2 * A * B,
      B * B + 2 * A * C - dot(G, G) * minDSquared,
      2 * A * D + 2 * B * C - 2 * dot(G, F) * minDSquared,
      2 * B * D + C * C - (2 * dot(G, E) + dot(F, F)) * minDSquared,
      2 * C * D - 2 * dot(F, E) * minDSquared,
      D * D - dot(E, E) * minDSquared,
    ],
    6,
    false,
    result,
  );
}

/**
 * Time intervals in [0, 1] where a polynomial has the requested sign.
 *
 * Polynomial coefficients descend by degree as in CTCD.cpp's `findIntervals`,
 * with `rpoly` and `getQuadRoots` replaced by the core's unit-interval root
 * solver. Above degree two the source's sign bound skips polynomials that
 * cannot take the requested sign on [0, 1].
 *
 * The source keeps every closed interval between consecutive sorted roots
 * whose midpoint has the sign, so a root where the sign changes closes the
 * kept side. A root where it does not change has even multiplicity: there
 * `getQuadRoots` (`D >= 0`) and `rpoly` return the root twice, and
 * `checkInterval(t, t, ...)` keeps `[t, t]` because the polynomial is zero
 * at it; a root at 0 or 1 gives `checkInterval(0, 0, ...)` or
 * `checkInterval(1, 1, ...)` the same way. The core solver returns each
 * distinct root once and certifies tangencies by an exact Sturm count, so a
 * closed `[t, t]` at every root in [0, 1] keeps the same equalities without
 * re-evaluating the rounded sign at the root.
 */
function findIntervals(
  polynomial: readonly number[],
  degree: number,
  positive: boolean,
  result: TimeInterval[],
): void {
  let magnitude: number = 0;
  for (let i: number = 0; i <= degree; ++i)
    magnitude = Math.max(magnitude, Math.abs(polynomial[i]!));
  if (magnitude === 0) {
    result.push([0, 1]);
    return;
  }
  let start: number = 0;
  while (start < degree && polynomial[start] === 0) ++start;
  const reduced: number[] = [];
  for (let i: number = start; i <= degree; ++i) reduced.push(polynomial[i]! / magnitude);
  const reducedDegree: number = degree - start;
  if (reducedDegree === 0) {
    const value: number = reduced[0]!;
    if ((positive && value >= 0) || (!positive && value <= 0)) result.push([0, 1]);
    return;
  }
  if (reducedDegree > 2 && !couldHaveSign(reduced, reducedDegree, positive)) return;
  const ascending: readonly number[] = reduced.slice().reverse();
  const roots: readonly number[] = polynomialUnitRoots(ascending);
  const inner: number[] = roots.filter(
    (root: number): boolean => root > 0 && root < 1,
  );
  const cuts: number[] = [0, ...inner, 1];
  for (let i: number = 0; i + 1 < cuts.length; ++i) {
    const lower: number = cuts[i]!;
    const upper: number = cuts[i + 1]!;
    if (!(upper > lower)) continue;
    const value: number = evaluate(reduced, reducedDegree, (lower + upper) / 2);
    if ((positive && value >= 0) || (!positive && value <= 0)) result.push([lower, upper]);
  }
  for (const root of roots)
    if (root >= 0 && root <= 1) result.push([root, root]);
}

function couldHaveSign(
  polynomial: readonly number[],
  degree: number,
  positive: boolean,
): boolean {
  let bound: number = 0;
  if ((positive && polynomial[0]! > 0) || (!positive && polynomial[0]! < 0))
    bound = polynomial[0]!;
  for (let i: number = 1; i < degree; ++i)
    if ((positive && polynomial[i]! > 0) || (!positive && polynomial[i]! < 0))
      bound += polynomial[i]!;
  bound += polynomial[degree]!;
  return !((positive && bound < 0) || (!positive && bound > 0));
}

function evaluate(
  polynomial: readonly number[],
  degree: number,
  time: number,
): number {
  let value: number = polynomial[0]!;
  for (let i: number = 1; i <= degree; ++i) value = value * time + polynomial[i]!;
  return value;
}

function intersectIntervals(intervals: readonly TimeInterval[]): TimeInterval | null {
  let lower: number = 0;
  let upper: number = 1;
  for (const interval of intervals) {
    lower = Math.max(lower, interval[0]);
    upper = Math.min(upper, interval[1]);
  }
  return lower <= upper ? [lower, upper] : null;
}

function overlaps(a: TimeInterval, b: TimeInterval): boolean {
  return !(a[0] > b[1] || b[0] > a[1]);
}

function pointTriangleDistance(
  point: Point,
  first: Point,
  second: Point,
  third: Point,
): number {
  const ab = subtract(second, first);
  const ac = subtract(third, first);
  const ap = subtract(point, first);
  const d1: number = dot(ab, ap);
  const d2: number = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return length(ap);
  const bp = subtract(point, second);
  const d3: number = dot(ab, bp);
  const d4: number = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return length(bp);
  if (d1 * d4 - d3 * d2 <= 0 && d1 >= 0 && d3 <= 0) {
    const ratio: number = d1 / (d1 - d3);
    return length(subtract(point, add(first, scale(ab, ratio))));
  }
  const cp = subtract(point, third);
  const d5: number = dot(ab, cp);
  const d6: number = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return length(cp);
  if (d5 * d2 - d1 * d6 <= 0 && d2 >= 0 && d6 <= 0) {
    const ratio: number = d2 / (d2 - d6);
    return length(subtract(point, add(first, scale(ac, ratio))));
  }
  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const ratio: number = (d4 - d3) / ((d4 - d3) + (d5 - d6));
    return length(subtract(point, add(second, scale(subtract(third, second), ratio))));
  }
  const sum: number = 1 / (va + (d5 * d2 - d1 * d6) + (d1 * d4 - d3 * d2));
  const alongB: number = (d5 * d2 - d1 * d6) * sum;
  const alongC: number = (d1 * d4 - d3 * d2) * sum;
  return length(subtract(point, add(first, add(scale(ab, alongB), scale(ac, alongC)))));
}

function pointSegmentDistance(point: Point, first: Point, second: Point): number {
  const edge = subtract(second, first);
  const offset = subtract(point, first);
  const square: number = dot(edge, edge);
  if (!(square > 0)) return length(offset);
  const ratio: number = Math.max(0, Math.min(1, dot(offset, edge) / square));
  return length(subtract(offset, scale(edge, ratio)));
}

function readPoint(values: Float64Array, slot: number): Point {
  return [values[3 * slot]!, values[3 * slot + 1]!, values[3 * slot + 2]!];
}

function add(a: Point, b: Point): Point {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function subtract(a: Point, b: Point): Point {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale(a: Point, factor: number): Point {
  return [a[0] * factor, a[1] * factor, a[2] * factor];
}

function dot(a: Point, b: Point): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(a: Point, b: Point): Point {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function length(a: Point): number {
  return Math.sqrt(dot(a, a));
}
