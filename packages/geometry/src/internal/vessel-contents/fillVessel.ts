import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath as Math3 } from "../../math/algebra/AutoMovieGeometryMath";
import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import {
  acosBinary64,
  cbrtBinary64,
  cosBinary64,
  writeSineCosine,
} from "../binary64/binary64Operations";
import { searchSorted } from "../sorted-search/searchSorted";
import type { IVesselFaces } from "./IVesselFaces";
import type { IVesselRoom } from "./IVesselRoom";
import type { IVesselSweep } from "./IVesselSweep";
import { cutBelow } from "./cutBelow";
import { meanTriangleDepth } from "./meanTriangleDepth";
import { measureBelow } from "./measureBelow";
import { solveVesselSlab } from "./solveVesselSlab";
import { sweepVessel } from "./sweepVessel";

/**
 * Prepare the room inside a vessel for what lies in it.
 *
 * What lies in it is the part of the room below a plane. No flow is solved: how full the room is, is
 * stated, and the plane stands where that share fits below it. Between consecutive vertex heights
 * along the surface normal, the submerged volume is an exact cubic polynomial `V(h)`, so solving for
 * `h` brackets the single active slab by sweep-line and solves that exact cubic via safeguarded
 * Newton iteration without repeated full-mesh bisection sweeps.
 */
export function fillVessel({
  positions,
  indices,
}: AutoMovieGeometryVesselContents.IProps): IVesselRoom {
  const triCount: number = Math.floor(indices.length / 3);
  const triangles: Float64Array = new Float64Array(triCount * 9);
  for (let i: number = 0; i < triCount * 3; ++i) {
    const point: number = indices[i]!;
    triangles[3 * i] = positions[3 * point]!;
    triangles[3 * i + 1] = positions[3 * point + 1]!;
    triangles[3 * i + 2] = positions[3 * point + 2]!;
  }
  const signed: number = measureBelow(triangles, UP, spanOf(triangles, UP)[1]);
  const volume: number = Math.abs(signed);
  // A room that is stated by the faces of its vessel is seen from inside; flip winding in place.
  if (signed < 0) {
    for (let at: number = 0; at < triangles.length; at += 9) {
      const bx: number = triangles[at + 3]!;
      const by: number = triangles[at + 4]!;
      const bz: number = triangles[at + 5]!;
      triangles[at + 3] = triangles[at + 6]!;
      triangles[at + 4] = triangles[at + 7]!;
      triangles[at + 5] = triangles[at + 8]!;
      triangles[at + 6] = bx;
      triangles[at + 7] = by;
      triangles[at + 8] = bz;
    }
  }

  // Pack unique referenced vertices once for fast height sorting in a sweep.
  const vertSlot: Map<number, number> = new Map();
  const triVerts: Int32Array = new Int32Array(triCount * 3);
  for (let t: number = 0; t < triCount; ++t) {
    const a: number = indices[3 * t]!;
    const b: number = signed >= 0 ? indices[3 * t + 1]! : indices[3 * t + 2]!;
    const c: number = signed >= 0 ? indices[3 * t + 2]! : indices[3 * t + 1]!;
    const raw: readonly [number, number, number] = [a, b, c];
    for (let k: number = 0; k < 3; ++k) {
      const v: number = raw[k]!;
      let slot: number | undefined = vertSlot.get(v);
      if (slot === undefined) {
        slot = vertSlot.size;
        vertSlot.set(v, slot);
      }
      triVerts[3 * t + k] = slot;
    }
  }
  const vertCount: number = vertSlot.size;
  const uniqueVerts: Float64Array = new Float64Array(3 * vertCount);
  for (const [v, slot] of vertSlot) {
    uniqueVerts[3 * slot] = positions[3 * v]!;
    uniqueVerts[3 * slot + 1] = positions[3 * v + 1]!;
    uniqueVerts[3 * slot + 2] = positions[3 * v + 2]!;
  }
  // Precompute oriented triangle area vectors `0.5 * ((b - a) x (c - a))`.
  const triNormals: Float64Array = new Float64Array(3 * triCount);
  for (let t: number = 0; t < triCount; ++t) {
    const at: number = 9 * t;
    const ux: number = triangles[at + 3]! - triangles[at]!;
    const uy: number = triangles[at + 4]! - triangles[at + 1]!;
    const uz: number = triangles[at + 5]! - triangles[at + 2]!;
    const vx: number = triangles[at + 6]! - triangles[at]!;
    const vy: number = triangles[at + 7]! - triangles[at + 1]!;
    const vz: number = triangles[at + 8]! - triangles[at + 2]!;
    triNormals[3 * t] = 0.5 * (uy * vz - uz * vy);
    triNormals[3 * t + 1] = 0.5 * (uz * vx - ux * vz);
    triNormals[3 * t + 2] = 0.5 * (ux * vy - uy * vx);
  }
  const faces: IVesselFaces = {
    vertices: uniqueVerts,
    corners: triVerts,
    areas: triNormals,
    volume,
  };

  // Call-scoped scratch and last-orientation hoist owned solely by this prepared room.
  let scratch: IVesselSweep | undefined;
  let cachedUpX: number = 0;
  let cachedUpY: number = 0;
  let cachedUpZ: number = 0;
  let cachedRepose: number = 0;
  let cachedReader:
    | ((share: number) => AutoMovieGeometryVesselContents.ISurface)
    | undefined;
  let holdDepths: Float64Array | undefined;

  function surface({
    share,
    up,
    repose,
  }: AutoMovieGeometryVesselContents.IFilling): AutoMovieGeometryVesselContents.ISurface {
    const rest: number = repose ?? 0;
    const upX: number = up.x;
    const upY: number = up.y;
    const upZ: number = up.z;
    if (
      cachedReader === undefined ||
      !Object.is(cachedUpX, upX) ||
      !Object.is(cachedUpY, upY) ||
      !Object.is(cachedUpZ, upZ) ||
      !Object.is(cachedRepose, rest)
    ) {
      cachedReader = readSurfaces(
        faces,
        repose === undefined
          ? { up: { x: upX, y: upY, z: upZ } }
          : { up: { x: upX, y: upY, z: upZ }, repose },
        (scratch ??= roomForSweep(faces)),
      );
      cachedUpX = upX;
      cachedUpY = upY;
      cachedUpZ = upZ;
      cachedRepose = rest;
    }
    return cachedReader(share);
  }

  function holdsNormal(
    nx: number,
    ny: number,
    nz: number,
    lx: number,
    ly: number,
    lz: number,
  ): number {
    if (volume === 0 || vertCount === 0) return 0;
    const height: number = nx * lx + ny * ly + nz * lz;
    const depths: Float64Array = (holdDepths ??= new Float64Array(vertCount));
    let minD: number = Infinity;
    let maxD: number = -Infinity;
    for (let v: number = 0; v < vertCount; ++v) {
      const d: number =
        height -
        nx * uniqueVerts[3 * v]! -
        ny * uniqueVerts[3 * v + 1]! -
        nz * uniqueVerts[3 * v + 2]!;
      depths[v] = d;
      if (d < minD) minD = d;
      if (d > maxD) maxD = d;
    }
    // Extreme-vertex short-circuit: all vertices on/above or on/below lip plane.
    if (maxD <= 0) return 0;
    if (minD >= 0) return 1;
    let submerged: number = 0;
    for (let t: number = 0; t < triCount; ++t) {
      const a: number = depths[triVerts[3 * t]!]!;
      const b: number = depths[triVerts[3 * t + 1]!]!;
      const c: number = depths[triVerts[3 * t + 2]!]!;
      if (a <= 0 && b <= 0 && c <= 0) continue;
      const shown: number =
        nx * triNormals[3 * t]! +
        ny * triNormals[3 * t + 1]! +
        nz * triNormals[3 * t + 2]!;
      submerged -= shown * meanTriangleDepth(a, b, c);
    }
    return Math.max(0, Math.min(1, submerged / volume));
  }

  function holds(up: IAutoMovieVector3, lip: IAutoMovieVector3): number {
    if (volume === 0 || vertCount === 0) return 0;
    return holdsNormal(up.x, up.y, up.z, lip.x, lip.y, lip.z);
  }

  return {
    volume,
    surface,
    surfaces: (stands) => readSurfaces(faces, stands, roomForSweep(faces)),
    holds,
    cut: ({ normal: { x, y, z }, height }) =>
      cutBelow(triangles, [x, y, z], height),
    tilts: (about, lip) => {
      if (volume === 0) return (share: number): number => (share > 0 ? 0 : 180);
      const ax: number = about.x;
      const ay: number = about.y;
      const az: number = about.z;
      const lx: number = lip.x;
      const ly: number = lip.y;
      const lz: number = lip.z;
      const count: number = 180 / STEP + 1;
      const half: number = (count - 1) >> 1;
      const rows: Float64Array = new Float64Array(count);
      const heldAt = (sine: number, cosine: number): number => {
        // The turn of the vessel turns what is up the other way in its own axes.
        const along: number = ay * (1 - cosine);
        return holdsNormal(
          ax * along + sine * az,
          ay * along + cosine,
          az * along - sine * ax,
          lx,
          ly,
          lz,
        );
      };
      // Use combined sine/cosine evaluation and 180° - θ symmetry (17 trig calls vs 74).
      rows[0] = heldAt(0, 1);
      rows[half] = heldAt(1, 0);
      rows[count - 1] = heldAt(0, -1);
      const trig: Float64Array = new Float64Array(2);
      for (let row: number = 1; row < half; ++row) {
        writeSineCosine(Math3.radians(row * STEP), trig, 0);
        const sine: number = trig[0]!;
        const cosine: number = trig[1]!;
        rows[row] = heldAt(sine, cosine);
        rows[count - 1 - row] = heldAt(sine, -cosine);
      }
      let monotone: boolean = true;
      for (let row: number = 1; row < count; ++row) {
        if (rows[row]! > rows[row - 1]!) {
          monotone = false;
          break;
        }
      }
      return (share) => {
        let row: number;
        if (monotone) {
          let lo: number = 0;
          let hi: number = count;
          while (lo < hi) {
            const mid: number = (lo + hi) >> 1;
            if (rows[mid]! >= share) lo = mid + 1;
            else hi = mid;
          }
          row = lo < count ? lo : -1;
        } else {
          row = -1;
          for (let i: number = 0; i < count; ++i) {
            if (rows[i]! < share) {
              row = i;
              break;
            }
          }
        }
        if (row === 0) return 0;
        if (row < 0) return 180;
        const before: number = rows[row - 1]!;
        const after: number = rows[row]!;
        return STEP * (row - 1 + (before - share) / (before - after));
      };
    },
  };
}

/** Degrees between two rows of the table over the tilt. */
const STEP: number = 5;

/** Maximum safeguarded Newton polish steps after closed-form cubic solve. */
const MAX_POLISH_STEPS: number = 4;

const UP: readonly number[] = [0, 1, 0];

function roomForSweep({ vertices, corners }: IVesselFaces): IVesselSweep {
  const vertCount: number = vertices.length / 3;
  return {
    heights: new Float64Array(vertCount),
    levels: new Float64Array(vertCount),
    ranks: new Int32Array(vertCount),
    shown: new Float64Array(corners.length / 3),
    reached: new Float64Array(vertCount),
    changes: new Float64Array(4 * vertCount),
    cubics: new Float64Array(4 * vertCount),
    low: 0,
    invSpan: 0,
  };
}

/**
 * Read the surface of any share for one way of standing. The first share between empty and full
 * sweeps the vessel, and each later one searches what that sweep wrote.
 */
function readSurfaces(
  faces: IVesselFaces,
  { up, repose = 0 }: Omit<AutoMovieGeometryVesselContents.IFilling, "share">,
  sweep: IVesselSweep,
): (share: number) => AutoMovieGeometryVesselContents.ISurface {
  const { vertices, volume } = faces;
  const { heights, reached } = sweep;
  const [nx, ny, nz]: readonly number[] = leanFrom(up, repose);
  const normal: IAutoMovieVector3 = { x: nx!, y: ny!, z: nz! };
  if (heights.length === 0) return () => ({ normal, height: 0 });

  let low: number = Infinity;
  let high: number = -Infinity;
  for (let v: number = 0; v < heights.length; ++v) {
    const h: number =
      normal.x * vertices[3 * v]! +
      normal.y * vertices[3 * v + 1]! +
      normal.z * vertices[3 * v + 2]!;
    heights[v] = h;
    if (h < low) low = h;
    if (h > high) high = h;
  }

  let count: number = 0;
  let slab: number = -1;
  let poly: ReturnType<typeof solveVesselSlab> | undefined;
  const cubicOf = (k: number): ReturnType<typeof solveVesselSlab> => {
    if (poly === undefined || slab !== k) {
      poly = solveVesselSlab(faces, sweep, k);
      slab = k;
    }
    return poly;
  };

  return (share) => {
    const clamped: number = Math.min(1, Math.max(0, share));
    if (clamped <= 0 || volume === 0 || high <= low)
      return { normal, height: low };
    if (clamped >= 1) return { normal, height: high };

    const wanted: number = clamped * volume;
    if (count === 0) count = sweepVessel(faces, normal, sweep, low, high - low);
    if (count <= 1) return { normal, height: low };

    // The rounding of the sweep can miss the slab by one, which its own cubic tells.
    let k: number = Math.min(
      count - 2,
      searchSorted(reached, wanted, "left", count - 1),
    );
    let cubic: ReturnType<typeof solveVesselSlab> = cubicOf(k);
    while (k > 0 && cubic.c0 > wanted) cubic = cubicOf(--k);
    while (
      k < count - 2 &&
      cubic.c0 + cubic.dz * (cubic.c1 +
        cubic.dz * (cubic.c2 +
        cubic.dz * cubic.c3)) < wanted
    )
      cubic = cubicOf(++k);

    const { c0, c1, c2, c3, dz, zLo } = cubic;
    const u: number = solveSlabCubicRoot(c0, c1, c2, c3, dz, wanted, volume);
    return { normal, height: zLo + u };
  };
}

/**
 * Closed-form root of the monotone slab cubic `c0 + c1*u + c2*u^2 + c3*u^3 = wanted` on `[0, dz]`,
 * followed by at most a couple of safeguarded Newton polish steps to recover full binary64 precision.
 */
function solveSlabCubicRoot(
  c0: number,
  c1: number,
  c2: number,
  c3: number,
  dz: number,
  wanted: number,
  volume: number,
): number {
  const d0: number = c0 - wanted;
  if (d0 >= 0 || dz <= 0) return 0;
  const fHi: number = d0 + dz * (c1 + dz * (c2 + dz * c3));
  if (fHi <= 0) return dz;

  // Rescale u = t * dz onto [0, 1] for well-conditioned closed-form root selection.
  const p0: number = d0;
  const p1: number = c1 * dz;
  const p2: number = c2 * dz * dz;
  const p3: number = c3 * dz * dz * dz;
  const mag: number = Math.max(
    Math.abs(p0),
    Math.abs(p1),
    Math.abs(p2),
    Math.abs(p3),
  );
  let t: number = 0.5;
  if (mag > 0) {
    const a: number = p3 / mag;
    const b: number = p2 / mag;
    const c: number = p1 / mag;
    const d: number = p0 / mag;
    if (Math.abs(a) <= 1e-12) {
      if (Math.abs(b) <= 1e-12) {
        t = c > 0 ? Math.min(1, Math.max(0, -d / c)) : 0.5;
      } else {
        const disc: number = Math.max(0, c * c - 4 * b * d);
        const denom: number = c + Math.sqrt(disc);
        t = denom > 0 ? Math.min(1, Math.max(0, (-2 * d) / denom)) : 0.5;
      }
    } else {
      const qb: number = b / a;
      const qc: number = c / a;
      const qd: number = d / a;
      const shift: number = qb / 3;
      const p: number = qc - qb * shift;
      const q: number = (2 * qb * qb * qb - 9 * qb * qc + 27 * qd) / 27;
      const halfQ: number = 0.5 * q;
      const thirdP: number = p / 3;
      const disc: number = halfQ * halfQ + thirdP * thirdP * thirdP;
      if (disc > 0) {
        const s: number = Math.sqrt(disc);
        const cand: number =
          cbrtBinary64(-halfQ + s) + cbrtBinary64(-halfQ - s) - shift;
        if (cand >= 0 && cand <= 1) t = cand;
      } else {
        const r: number = 2 * Math.sqrt(Math.max(0, -thirdP));
        const denom: number = p * r;
        const arg: number = denom !== 0
          ? Math.min(1, Math.max(-1, (3 * q) / denom))
          : 0;
        const theta: number = acosBinary64(arg) / 3;
        const twoThirdPi: number = (2 * Math.PI) / 3;
        let bestErr: number = Infinity;
        for (let k: number = 0; k < 3; ++k) {
          const cand: number = r * cosBinary64(theta - k * twoThirdPi) - shift;
          if (cand < -1e-9 || cand > 1 + 1e-9) continue;
          const clamped: number = Math.min(1, Math.max(0, cand));
          const err: number = Math.abs(
            d + clamped * (c + clamped * (b + clamped * a)),
          );
          if (err < bestErr) {
            bestErr = err;
            t = clamped;
          }
        }
      }
    }
  }

  let lo: number = 0;
  let hi: number = dz;
  let u: number = t * dz;
  const uTol: number = 1e-14 * Math.max(1, dz);
  const vTol: number = 1e-15 * volume;
  for (let iter: number = 0; iter < MAX_POLISH_STEPS; ++iter) {
    const diff: number = d0 + u * (c1 + u * (c2 + u * c3));
    if (Math.abs(diff) <= vTol || hi - lo <= uTol) break;
    if (diff < 0) lo = u;
    else hi = u;
    const deriv: number = c1 + u * (2 * c2 + 3 * c3 * u);
    const next: number = deriv > 0 ? u - diff / deriv : 0.5 * (lo + hi);
    u = next > lo && next < hi ? next : 0.5 * (lo + hi);
  }
  return u;
}

/** The least and the greatest height of corners along a normal. */
function spanOf(
  triangles: ArrayLike<number>,
  [nx, ny, nz]: readonly number[],
): readonly [number, number] {
  const n0: number = nx!;
  const n1: number = ny!;
  const n2: number = nz!;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let at: number = 0; at < triangles.length; at += 3) {
    const height: number =
      n0 * triangles[at]! + n1 * triangles[at + 1]! + n2 * triangles[at + 2]!;
    if (height < low) low = height;
    if (height > high) high = height;
  }
  return low <= high ? [low, high] : [0, 0];
}

/**
 * Lean what is up toward the Y axis of the vessel by the angle at which a heap still stands. Grain keeps
 * its surface in the vessel up to that angle, and a liquid, whose angle is 0, lies level at once.
 */
function leanFrom(
  { x, y, z }: IAutoMovieVector3,
  repose: number,
): readonly number[] {
  const tilt: number = Math3.acos(Math.min(1, Math.max(-1, y)));
  const rest: number = Math3.radians(repose);
  const sine: number = Math3.sin(tilt);
  if (rest <= 0 || sine === 0) return [x, y, z];
  if (tilt <= rest) return UP;
  const own: number = Math3.sin(tilt - rest) / sine;
  const other: number = Math3.sin(rest) / sine;
  return [own * x, own * y + other, own * z];
}
