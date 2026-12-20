import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../../binary64/binary64Operations";
import type { IPhysicalShapePenetration } from "./IPhysicalShapePenetration";

const LOW_SCALE: number = powBinary64(2, -511);
const HIGH_SCALE: number = powBinary64(2, 511);

// Squaring a triple product requires six powers of the coordinate scale.
const SMALL_SIMPLEX = powBinary64(2, -160);
const LARGE_SIMPLEX = powBinary64(2, 160);
const OTHER_AXES: readonly IAutoMovieVector3[] = [
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
  { x: -1, y: 0, z: 0 },
  { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: -1 },
];

function vecLen(x: number, y: number, z: number): number {
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return largest > 0 && (largest < LOW_SCALE || largest > HIGH_SCALE)
    ? Math.hypot(x, y, z)
    : Math.sqrt(x * x + y * y + z * z);
}

/** A starting allocation, following Jolt's triangle workspace size. */
const INITIAL_FACES: number = 256;

/** Binary64 roundoff in a signed plane distance, relative to its scale. */
const PLANE_ROUNDOFF: number = 8 * Number.EPSILON;

/** Roundoff when comparing unit normals on the same supporting plane. */
const COPLANAR_ROUNDOFF: number = 4 * PLANE_ROUNDOFF;

/** Dimensionless guard for a barycentric solve's products and division. */
const BARYCENTRIC_ROUNDOFF: number = 1e-10;

// Reusable EPA horizon edge storage (synchronous non-reentrant solver;
// Jolt `EPAConvexHullBuilder` keeps reusable horizon storage per solve).
const SHARED_HORIZON = new Uint32Array(6 * INITIAL_FACES);
const SHARED_NEG_DIR: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Read how deep two overlapping convex colliders interpenetrate.
 *
 * The Expanding Polytope Algorithm (van den Bergen 2003, section 4.3.8) runs
 * on `A - B`, seeded by GJK's intersection simplex (Gilbert, Johnson and
 * Keerthi 1988). It grows the hull beyond the nearest face until the support
 * gap meets the tolerance. A failed expansion restarts with another
 * enclosing simplex. EPA reads polytopes, so the pair contact hands it a
 * round shape's core. The nearest face gives the depth and normal; its
 * barycentric weights give the witnesses. Null when no positive-depth
 * overlap is found.
 */
export function physicalShapePenetration(
  supportA: (direction: IAutoMovieVector3) => IAutoMovieVector3,
  supportB: (direction: IAutoMovieVector3) => IAutoMovieVector3,
): IPhysicalShapePenetration | null {
  let unit = 1;
  function support(d: IAutoMovieVector3): IVertex {
    const a: IAutoMovieVector3 = supportA(d);
    SHARED_NEG_DIR.x = -d.x;
    SHARED_NEG_DIR.y = -d.y;
    SHARED_NEG_DIR.z = -d.z;
    const b: IAutoMovieVector3 = supportB(SHARED_NEG_DIR);
    return {
      p: { x: (a.x - b.x) / unit, y: (a.y - b.y) / unit, z: (a.z - b.z) / unit },
      a,
      b,
    };
  }
  const direction = { x: 1, y: 0, z: 0 };
  const first = support(direction);
  if (first.p.x <= 0) return null;
  let span = Math.max(first.p.x, Math.abs(first.p.y), Math.abs(first.p.z));
  if (span < SMALL_SIMPLEX || span > LARGE_SIMPLEX) {
    // A support close to the origin may be a grazing point on a large
    // body. Read the whole box before choosing an exact binary unit.
    for (const axis of OTHER_AXES) {
      const { p } = support(axis);
      span = Math.max(span, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
    }
    unit =
      powBinary64(2, Math.max(-1022, Math.min(1023, Math.floor(Math.log2(span)))));
    first.p.x /= unit;
    first.p.y /= unit;
    first.p.z /= unit;
  }
  let result = expand(support, direction, first);
  // A degenerate tetrahedron or exhausted GJK search cannot certify
  // separation. Try the other principal directions before reporting failure.
  if (result === undefined)
    for (const seed of OTHER_AXES) {
      result = expand(support, { ...seed }, support(seed));
      if (result !== undefined) break;
    }
  if (result === undefined)
    throw new RangeError("Convex contact failed to establish separation or a converged penetration depth.");
  // Only the Minkowski difference was scaled. The witnesses stayed in metres.
  if (result !== null) result.depth *= unit;
  return result;
}

/** Undefined asks for a new simplex. Null requires a separating support plane. */
function expand(
  support: (d: IAutoMovieVector3) => IVertex,
  direction: IAutoMovieVector3,
  seed: IVertex,
): IPhysicalShapePenetration | null | undefined {
  const simplex = enclose(support, direction, seed);
  if (simplex === null || simplex === undefined) return simplex;
  let scale: number = 0;
  for (let i: number = 0; i < simplex.length; ++i) {
    const vp: IAutoMovieVector3 = simplex[i]!.p;
    const len: number = vecLen(vp.x, vp.y, vp.z);
    if (len > scale) scale = len;
  }
  const tolerance: number = 1e-10 * scale;
  const roundoff: number = PLANE_ROUNDOFF * scale;

  // Bullet3 d3afe76132fc (`btGjkEpa2.cpp`, zlib) winds the entire tetrahedron
  // from its signed volume. A face through the origin cannot orient itself by
  // its plane distance, but the opposite vertex still determines its winding.
  const vertices: IVertex[] = simplex;
  const base: IFace | null = face(vertices, 0, 1, 2);
  const v0p: IAutoMovieVector3 = vertices[0]!.p;
  const v3p: IAutoMovieVector3 = vertices[3]!.p;
  const reverse: boolean =
    base !== null &&
    base.normal.x * (v3p.x - v0p.x) +
      base.normal.y * (v3p.y - v0p.y) +
      base.normal.z * (v3p.z - v0p.z) >
      0;
  let faces: IFace[] = [];
  const f0: IFace | null = base;
  const f1: IFace | null = face(vertices, 0, 3, 1);
  const f2: IFace | null = face(vertices, 0, 2, 3);
  const f3: IFace | null = face(vertices, 1, 3, 2);
  if (f0 !== null) faces.push(reverse ? flip(f0) : f0);
  if (f1 !== null) faces.push(reverse ? flip(f1) : f1);
  if (f2 !== null) faces.push(reverse ? flip(f2) : f2);
  if (f3 !== null) faces.push(reverse ? flip(f3) : f3);

  // Jolt's EPAConvexHullBuilder keeps reusable horizon and triangle storage.
  // Alternate the face lists while keeping this solver's existing order.
  let next: IFace[] = [];
  let horizon: Uint32Array = SHARED_HORIZON;
  let nearest: IFace | null = null;
  while (faces.length > 0) {
    nearest = faces[0]!;
    for (let i: number = 1; i < faces.length; ++i) {
      const candidate: IFace = faces[i]!;
      if (candidate.distance < nearest.distance) nearest = candidate;
    }
    const nn: IAutoMovieVector3 = nearest.normal;
    const v: IVertex = support(nn);
    const vp: IAutoMovieVector3 = v.p;
    const upper = vp.x * nn.x + vp.y * nn.y + vp.z * nn.z;
    if (!Number.isFinite(upper)) return undefined;
    if (upper <= 0) return null;
    if (upper - nearest.distance < tolerance) break;
    // A polytope has finitely many support vertex pairs. A repeated
    // difference with an open gap means this hull cannot grow correctly.
    for (const { p } of vertices)
      if (p.x === vp.x && p.y === vp.y && p.z === vp.z) return undefined;
    // Each visible face contributes at most three directed edges. Grow
    // before collecting them. No part of the previous horizon is live.
    if (6 * faces.length > horizon.length)
      horizon = new Uint32Array(Math.max(2 * horizon.length, 6 * faces.length));
    const index: number = vertices.push(v) - 1;

    let edgeCount: number = 0;
    let faceCount: number = 0;
    for (let i: number = 0; i < faces.length; ++i) {
      const f: IFace = faces[i]!;
      const from: IAutoMovieVector3 = vertices[f.a]!.p;
      const facing: number =
        f.normal.x * (vp.x - from.x) +
        f.normal.y * (vp.y - from.y) +
        f.normal.z * (vp.z - from.z);
      // MuJoCo da8449a12f4c (`horizonRec`, Apache-2.0) keeps faces whose
      // visibility is within roundoff. Cancelling their edges would open the
      // horizon on a coplanar face and create a spurious triangle.
      if (facing > roundoff) {
        edgeCount = edge(horizon, edgeCount, f.a, f.b);
        edgeCount = edge(horizon, edgeCount, f.b, f.c);
        edgeCount = edge(horizon, edgeCount, f.c, f.a);
      } else next[faceCount++] = f;
    }
    if (edgeCount === 0) return undefined;
    const enclosesOrigin: boolean = nearest.distance > roundoff;
    let defect: boolean = false;
    for (let i: number = 0; i < edgeCount; ++i) {
      const f: IFace | null = face(
        vertices,
        horizon[2 * i]!,
        horizon[2 * i + 1]!,
        index,
      );
      if (f === null) continue;
      if (enclosesOrigin && f.distance < 0) {
        defect = true;
        break;
      }
      next[faceCount++] = f;
    }
    if (defect || faceCount === 0) return undefined;
    next.length = faceCount;
    const previous: IFace[] = faces;
    faces = next;
    next = previous;
  }
  if (nearest === null) return undefined;
  if (nearest.distance <= 0) return undefined;

  // The origin's projection on the nearest face, in barycentric weights.
  const px: number = nearest.normal.x * nearest.distance;
  const py: number = nearest.normal.y * nearest.distance;
  const pz: number = nearest.normal.z * nearest.distance;
  let witness: IFace = nearest;
  let weights: [number, number, number] = barycentric(
    px,
    py,
    pz,
    vertices[nearest.a]!.p,
    vertices[nearest.b]!.p,
    vertices[nearest.c]!.p,
  );
  // Jolt Physics 7f019b736a52 (`EPAConvexHullBuilder.h`, MIT) uses the
  // coplanar triangle that contains the projection of the origin. Retain the
  // closest plane for depth and use the containing triangle for its witnesses.
  if (
    weights[0] < -BARYCENTRIC_ROUNDOFF ||
    weights[1] < -BARYCENTRIC_ROUNDOFF ||
    weights[2] < -BARYCENTRIC_ROUNDOFF
  ) {
    const coplanarDistance: number = 4 * roundoff;
    for (let i: number = 0; i < faces.length; ++i) {
      const candidate: IFace = faces[i]!;
      if (
        candidate === nearest ||
        Math.abs(candidate.distance - nearest.distance) > coplanarDistance ||
        Math.abs(candidate.normal.x - nearest.normal.x) > COPLANAR_ROUNDOFF ||
        Math.abs(candidate.normal.y - nearest.normal.y) > COPLANAR_ROUNDOFF ||
        Math.abs(candidate.normal.z - nearest.normal.z) > COPLANAR_ROUNDOFF
      )
        continue;
      const projected: [number, number, number] = barycentric(
        px,
        py,
        pz,
        vertices[candidate.a]!.p,
        vertices[candidate.b]!.p,
        vertices[candidate.c]!.p,
      );
      if (
        projected[0] >= -BARYCENTRIC_ROUNDOFF &&
        projected[1] >= -BARYCENTRIC_ROUNDOFF &&
        projected[2] >= -BARYCENTRIC_ROUNDOFF
      ) {
        witness = candidate;
        weights = projected;
        break;
      }
    }
  }
  const u: number = weights[0];
  const v: number = weights[1];
  const w: number = weights[2];
  const first: IVertex = vertices[witness.a]!;
  const second: IVertex = vertices[witness.b]!;
  const third: IVertex = vertices[witness.c]!;
  return {
    depth: nearest.distance,
    normal: nearest.normal,
    pointA: {
      x: first.a.x * u + second.a.x * v + third.a.x * w,
      y: first.a.y * u + second.a.y * v + third.a.y * w,
      z: first.a.z * u + second.a.z * v + third.a.z * w,
    },
    pointB: {
      x: first.b.x * u + second.b.x * v + third.b.x * w,
      y: first.b.y * u + second.b.y * v + third.b.y * w,
      z: first.b.z * u + second.b.z * v + third.b.z * w,
    },
  };
}

/** A Minkowski-difference vertex with the support points it came from. */
interface IVertex {
  /** The difference point, `a - b`. */
  p: IAutoMovieVector3;

  /** The first shape's support point. */
  a: IAutoMovieVector3;

  /** The second shape's support point. */
  b: IAutoMovieVector3;
}

/** An EPA face, wound outward, with its plane. */
interface IFace {
  /** First vertex index. */
  a: number;

  /** Second vertex index. */
  b: number;

  /** Third vertex index. */
  c: number;

  /** Outward unit normal. */
  normal: IAutoMovieVector3;

  /** Distance from the origin along the normal, in metres. */
  distance: number;
}

/** Add a directed horizon edge or remove its opposite, keeping the order. */
function edge(
  horizon: Uint32Array,
  count: number,
  from: number,
  to: number,
): number {
  for (let i: number = 0; i < count; ++i)
    if (horizon[2 * i] === to && horizon[2 * i + 1] === from) {
      horizon.copyWithin(2 * i, 2 * (i + 1), 2 * count);
      return count - 1;
    }
  horizon[2 * count] = from;
  horizon[2 * count + 1] = to;
  return count + 1;
}

/**
 * Build a face on three vertices as wound; null when degenerate.
 *
 * The unit normal follows the right-hand rule.
 */
function face(
  vertices: readonly IVertex[],
  a: number,
  b: number,
  c: number,
): IFace | null {
  const pa: IAutoMovieVector3 = vertices[a]!.p;
  const pb: IAutoMovieVector3 = vertices[b]!.p;
  const pc: IAutoMovieVector3 = vertices[c]!.p;
  const abx: number = pb.x - pa.x;
  const aby: number = pb.y - pa.y;
  const abz: number = pb.z - pa.z;
  const acx: number = pc.x - pa.x;
  const acy: number = pc.y - pa.y;
  const acz: number = pc.z - pa.z;
  const nx: number = aby * acz - abz * acy;
  const ny: number = abz * acx - abx * acz;
  const nz: number = abx * acy - aby * acx;
  const length: number = vecLen(nx, ny, nz);
  if (length <= 0) return null;
  const ux: number = nx / length;
  const uy: number = ny / length;
  const uz: number = nz / length;
  return {
    a,
    b,
    c,
    normal: { x: ux, y: uy, z: uz },
    distance: ux * pa.x + uy * pa.y + uz * pa.z,
  };
}

/** Wind a face the other way. */
function flip(f: IFace): IFace {
  return {
    a: f.a,
    b: f.c,
    c: f.b,
    normal: { x: -f.normal.x, y: -f.normal.y, z: -f.normal.z },
    distance: -f.distance,
  };
}

/** Find a difference tetrahedron reaching or enclosing the origin, or null. */
function enclose(
  support: (d: IAutoMovieVector3) => IVertex,
  direction: IAutoMovieVector3,
  first: IVertex,
): IVertex[] | null | undefined {
  if (
    first.p.x * direction.x + first.p.y * direction.y + first.p.z * direction.z <=
    0
  )
    return null;
  const simplex: IVertex[] = [first];
  direction.x = -first.p.x;
  direction.y = -first.p.y;
  direction.z = -first.p.z;
  for (let iteration: number = 0; iteration < 64; iteration++) {
    if (vecLen(direction.x, direction.y, direction.z) <= 0) return undefined;
    const v: IVertex = support(direction);
    if (
      v.p.x * direction.x + v.p.y * direction.y + v.p.z * direction.z <= 0
    )
      return null;
    simplex.push(v);
    if (reduceSimplex(simplex, direction)) return simplex;
  }
  return undefined;
}

function setTriple(
  out: IAutoMovieVector3,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): void {
  const abx: number = ay * bz - az * by;
  const aby: number = az * bx - ax * bz;
  const abz: number = ax * by - ay * bx;
  out.x = aby * cz - abz * cy;
  out.y = abz * cx - abx * cz;
  out.z = abx * cy - aby * cx;
}

function reduceLine(
  simplex: IVertex[],
  b: IVertex,
  a: IVertex,
  dir: IAutoMovieVector3,
): boolean {
  const abx: number = b.p.x - a.p.x;
  const aby: number = b.p.y - a.p.y;
  const abz: number = b.p.z - a.p.z;
  const aox: number = -a.p.x;
  const aoy: number = -a.p.y;
  const aoz: number = -a.p.z;
  if (abx * aox + aby * aoy + abz * aoz <= 0) {
    simplex[0] = a;
    simplex.length = 1;
    dir.x = aox;
    dir.y = aoy;
    dir.z = aoz;
    return false;
  }
  // The origin on the segment's line leaves no normal toward it: any
  // direction perpendicular to the segment completes the simplex.
  simplex[0] = b;
  simplex[1] = a;
  simplex.length = 2;
  setTriple(dir, abx, aby, abz, aox, aoy, aoz, abx, aby, abz);
  if (vecLen(dir.x, dir.y, dir.z) <= 0) {
    setPerpendicular(dir, abx, aby, abz);
  }
  return false;
}

function reduceTriangle(
  simplex: IVertex[],
  c: IVertex,
  b: IVertex,
  a: IVertex,
  dir: IAutoMovieVector3,
): boolean {
  const abx: number = b.p.x - a.p.x;
  const aby: number = b.p.y - a.p.y;
  const abz: number = b.p.z - a.p.z;
  const acx: number = c.p.x - a.p.x;
  const acy: number = c.p.y - a.p.y;
  const acz: number = c.p.z - a.p.z;
  const aox: number = -a.p.x;
  const aoy: number = -a.p.y;
  const aoz: number = -a.p.z;
  const abcx: number = aby * acz - abz * acy;
  const abcy: number = abz * acx - abx * acz;
  const abcz: number = abx * acy - aby * acx;

  const acNx: number = abcy * acz - abcz * acy;
  const acNy: number = abcz * acx - abcx * acz;
  const acNz: number = abcx * acy - abcy * acx;
  if (acNx * aox + acNy * aoy + acNz * aoz > 0) {
    if (acx * aox + acy * aoy + acz * aoz > 0) {
      simplex[0] = c;
      simplex[1] = a;
      simplex.length = 2;
      setTriple(dir, acx, acy, acz, aox, aoy, aoz, acx, acy, acz);
      return false;
    }
    return reduceLine(simplex, b, a, dir);
  }

  const abNx: number = aby * abcz - abz * abcy;
  const abNy: number = abz * abcx - abx * abcz;
  const abNz: number = abx * abcy - aby * abcx;
  if (abNx * aox + abNy * aoy + abNz * aoz > 0)
    return reduceLine(simplex, b, a, dir);

  if (abcx * aox + abcy * aoy + abcz * aoz > 0) {
    simplex[0] = c;
    simplex[1] = b;
    simplex[2] = a;
    simplex.length = 3;
    dir.x = abcx;
    dir.y = abcy;
    dir.z = abcz;
    return false;
  }
  simplex[0] = b;
  simplex[1] = c;
  simplex[2] = a;
  simplex.length = 3;
  dir.x = -abcx;
  dir.y = -abcy;
  dir.z = -abcz;
  return false;
}

// FCL ae86ecde7880 (`simplexToPolytope4`, BSD-3-Clause) treats a starter
// face through the origin separately. Let EPA enclose that boundary instead
// of repeatedly reducing GJK to a face because of cancellation.
function originOutsideOutward(
  nx: number,
  ny: number,
  nz: number,
  ox: number,
  oy: number,
  oz: number,
  aox: number,
  aoy: number,
  aoz: number,
): boolean {
  let fx: number = nx;
  let fy: number = ny;
  let fz: number = nz;
  if (nx * ox + ny * oy + nz * oz > 0) {
    fx = -nx;
    fy = -ny;
    fz = -nz;
  }
  const x: number = fx * aox;
  const y: number = fy * aoy;
  const z: number = fz * aoz;
  const side: number = x + y + z;
  return (
    side > 0 &&
    side > PLANE_ROUNDOFF * (Math.abs(x) + Math.abs(y) + Math.abs(z))
  );
}

/** Reduce a simplex in place, newest last, toward the origin (Ericson 2005, 9.5). */
function reduceSimplex(simplex: IVertex[], dir: IAutoMovieVector3): boolean {
  const len: number = simplex.length;
  if (len === 2) return reduceLine(simplex, simplex[0]!, simplex[1]!, dir);
  if (len === 3)
    return reduceTriangle(simplex, simplex[0]!, simplex[1]!, simplex[2]!, dir);
  const d: IVertex = simplex[0]!;
  const c: IVertex = simplex[1]!;
  const b: IVertex = simplex[2]!;
  const a: IVertex = simplex[3]!;
  const aox: number = -a.p.x;
  const aoy: number = -a.p.y;
  const aoz: number = -a.p.z;
  const abx: number = b.p.x - a.p.x;
  const aby: number = b.p.y - a.p.y;
  const abz: number = b.p.z - a.p.z;
  const acx: number = c.p.x - a.p.x;
  const acy: number = c.p.y - a.p.y;
  const acz: number = c.p.z - a.p.z;
  const adx: number = d.p.x - a.p.x;
  const ady: number = d.p.y - a.p.y;
  const adz: number = d.p.z - a.p.z;

  if (
    originOutsideOutward(
      aby * acz - abz * acy,
      abz * acx - abx * acz,
      abx * acy - aby * acx,
      adx,
      ady,
      adz,
      aox,
      aoy,
      aoz,
    )
  )
    return reduceTriangle(simplex, c, b, a, dir);
  if (
    originOutsideOutward(
      acy * adz - acz * ady,
      acz * adx - acx * adz,
      acx * ady - acy * adx,
      abx,
      aby,
      abz,
      aox,
      aoy,
      aoz,
    )
  )
    return reduceTriangle(simplex, d, c, a, dir);
  if (
    originOutsideOutward(
      ady * abz - adz * aby,
      adz * abx - adx * abz,
      adx * aby - ady * abx,
      acx,
      acy,
      acz,
      aox,
      aoy,
      aoz,
    )
  )
    return reduceTriangle(simplex, b, d, a, dir);
  return true;
}

/** Write a direction perpendicular to a nonzero vector. */
function setPerpendicular(
  out: IAutoMovieVector3,
  vx: number,
  vy: number,
  vz: number,
): void {
  const ax: number = Math.abs(vx);
  const ay: number = Math.abs(vy);
  const az: number = Math.abs(vz);
  if (ax <= ay && ax <= az) {
    // cross(v, (1, 0, 0))
    out.x = 0;
    out.y = vz;
    out.z = -vy;
  } else if (ay <= az) {
    // cross(v, (0, 1, 0))
    out.x = -vz;
    out.y = 0;
    out.z = vx;
  } else {
    // cross(v, (0, 0, 1))
    out.x = vy;
    out.y = -vx;
    out.z = 0;
  }
}

/** Read barycentric weights on a triangle's plane (Ericson 2005, 3.4). */
function barycentric(
  px: number,
  py: number,
  pz: number,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  c: IAutoMovieVector3,
): [number, number, number] {
  const v0x: number = b.x - a.x;
  const v0y: number = b.y - a.y;
  const v0z: number = b.z - a.z;
  const v1x: number = c.x - a.x;
  const v1y: number = c.y - a.y;
  const v1z: number = c.z - a.z;
  const v2x: number = px - a.x;
  const v2y: number = py - a.y;
  const v2z: number = pz - a.z;
  const d00: number = v0x * v0x + v0y * v0y + v0z * v0z;
  const d01: number = v0x * v1x + v0y * v1y + v0z * v1z;
  const d11: number = v1x * v1x + v1y * v1y + v1z * v1z;
  const d20: number = v2x * v0x + v2y * v0y + v2z * v0z;
  const d21: number = v2x * v1x + v2y * v1y + v2z * v1z;
  const denominator: number = d00 * d11 - d01 * d01;
  if (Math.abs(denominator) <= 0) return [1, 0, 0];
  const v: number = (d11 * d20 - d01 * d21) / denominator;
  const w: number = (d00 * d21 - d01 * d20) / denominator;
  return [1 - v - w, v, w];
}
