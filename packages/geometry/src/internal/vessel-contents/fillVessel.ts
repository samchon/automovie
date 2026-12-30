import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath as Math3 } from "../../math/algebra/AutoMovieGeometryMath";
import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import {
  acosBinary64,
  cbrtBinary64,
  ceilLog2Binary64,
  cosBinary64,
  hypotBinary64,
  writeSineCosine,
} from "../binary64/binary64Operations";
import { decomposeFiniteBinary64 } from "../binary64/binary64Operations/decomposeFiniteBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { roundDyadicQuotient } from "../binary64/binary64Operations/roundDyadicQuotient";
import { searchSorted } from "../sorted-search/searchSorted";
import type { IVesselCut } from "./IVesselCut";
import type { IVesselFaces } from "./IVesselFaces";
import type { IVesselRoom } from "./IVesselRoom";
import type { IVesselSweep } from "./IVesselSweep";
import { cutBelow } from "./cutBelow";
import { meanTriangleDepth } from "./meanTriangleDepth";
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
  // Pack unique referenced vertices once for fast height sorting in a sweep.
  const vertSlot: Map<number, number> = new Map();
  const triVerts: Int32Array = new Int32Array(triCount * 3);
  for (let i: number = 0; i < triVerts.length; ++i) {
    const v: number = indices[i]!;
    let slot: number | undefined = vertSlot.get(v);
    if (slot === undefined) {
      slot = vertSlot.size;
      vertSlot.set(v, slot);
    }
    triVerts[i] = slot;
  }
  const vertCount: number = vertSlot.size;
  const uniqueVerts: Float64Array = new Float64Array(3 * vertCount);
  const extent: number[] = [0, 0, 0];
  let top: number = -Infinity;
  for (const [v, slot] of vertSlot)
    for (let k: number = 0; k < 3; ++k) {
      const value: number = positions[3 * v + k]!;
      uniqueVerts[3 * slot + k] = value;
      if (k === 1 && value > top) top = value;
      extent[k] = Math.max(extent[k]!, Math.abs(value));
    }
  const powers: number[] = extent.map((size) =>
    size === 0 || (size >= powerOfTwo(-250) && size <= powerOfTwo(250))
      ? 0
      : Math.max(-1022, Math.min(1023, ceilLog2Binary64(size))),
  );
  const scaled: boolean = powers.some((power) => power !== 0);
  const units: number[] = powers.map(powerOfTwo);
  if (scaled)
    for (let i: number = 0; i < uniqueVerts.length; ++i)
      uniqueVerts[i]! /= units[i % 3]!;
  top /= units[1]!;
  let signed: number = 0;
  // Precompute oriented triangle area vectors `0.5 * ((b - a) x (c - a))`.
  const triNormals: Float64Array = new Float64Array(3 * triCount);
  for (let t: number = 0; t < triCount; ++t) {
    const a: number = 3 * triVerts[3 * t]!;
    const b: number = 3 * triVerts[3 * t + 1]!;
    const c: number = 3 * triVerts[3 * t + 2]!;
    const ux: number = uniqueVerts[b]! - uniqueVerts[a]!;
    const uy: number = uniqueVerts[b + 1]! - uniqueVerts[a + 1]!;
    const uz: number = uniqueVerts[b + 2]! - uniqueVerts[a + 2]!;
    const vx: number = uniqueVerts[c]! - uniqueVerts[a]!;
    const vy: number = uniqueVerts[c + 1]! - uniqueVerts[a + 1]!;
    const vz: number = uniqueVerts[c + 2]! - uniqueVerts[a + 2]!;
    triNormals[3 * t] = 0.5 * (uy * vz - uz * vy);
    triNormals[3 * t + 1] = 0.5 * (uz * vx - ux * vz);
    triNormals[3 * t + 2] = 0.5 * (ux * vy - uy * vx);
    // Every vertex is below or at the top. Integrate its vertical prism
    // with the same projected face area that the lip and sweep readers use.
    const depth: number = ((top - uniqueVerts[a + 1]!) +
      (top - uniqueVerts[b + 1]!) + (top - uniqueVerts[c + 1]!)) / 3;
    signed -= triNormals[3 * t + 1]! * depth;
  }
  const volume: number = Math.abs(signed);
  if (signed < 0) {
    for (let i: number = 0; i < triVerts.length; i += 3) {
      const temp: number = triVerts[i + 1]!;
      triVerts[i + 1] = triVerts[i + 2]!;
      triVerts[i + 2] = temp;
    }
    for (let i: number = 0; i < triNormals.length; ++i)
      triNormals[i] = -triNormals[i]!;
  }
  const faces: IVesselFaces = {
    vertices: uniqueVerts,
    corners: triVerts,
    areas: triNormals,
    volume,
  };

  // Call-scoped scratch and last-orientation hoist owned solely by this prepared room.
  let scratch: IVesselProjection | undefined;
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
      cachedReader = prepareSurfaces(
        repose === undefined
          ? { up: { x: upX, y: upY, z: upZ } }
          : { up: { x: upX, y: upY, z: upZ }, repose },
        (scratch ??= { heights: new Float64Array(vertCount) }),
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
    if (scaled) {
      nx *= units[0]!;
      ny *= units[1]!;
      nz *= units[2]!;
      const length: number = hypotBinary64(nx, ny, nz);
      nx /= length;
      ny /= length;
      nz /= length;
      lx /= units[0]!;
      ly /= units[1]!;
      lz /= units[2]!;
    }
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

  function prepareSurfaces(
    stands: Omit<AutoMovieGeometryVesselContents.IFilling, "share">,
    sweep: IVesselProjection,
  ): (share: number) => AutoMovieGeometryVesselContents.ISurface {
    const [nx, ny, nz] = leanFrom(stands.up, stands.repose ?? 0);
    const normal: IAutoMovieVector3 = Object.freeze({ x: nx!, y: ny!, z: nz! });
    if (!scaled) return readSurfaces(faces, normal, sweep);
    const x: number = nx! * units[0]!;
    const y: number = ny! * units[1]!;
    const z: number = nz! * units[2]!;
    const length: number = hypotBinary64(x, y, z);
    const read = readSurfaces(faces, {
      x: x / length, y: y / length, z: z / length,
    }, sweep);
    return (share) => ({ normal, height: read(share).height * length });
  }

  function cut({ normal, height }: AutoMovieGeometryVesselContents.ISurface): IVesselCut {
    const { x, y, z } = normal;
    const offsets: Float64Array = (holdDepths ??= new Float64Array(vertCount));
    if (!scaled) return cutBelow(uniqueVerts, [x, y, z], height, triVerts, offsets);
    const nx: number = x * units[0]!;
    const ny: number = y * units[1]!;
    const nz: number = z * units[2]!;
    const length: number = hypotBinary64(nx, ny, nz);
    const result: IVesselCut = cutBelow(
      uniqueVerts, [nx / length, ny / length, nz / length], height / length, triVerts, offsets,
    );
    for (const out of [result.walls, result.lid])
      for (let i: number = 0; i < out.length; ++i)
        out[i]! *= units[i % 3]!;
    return result;
  }

  return {
    volume: scaled
      ? roundDyadicQuotient(decomposeFiniteBinary64(volume), {
          significand: 1n,
          exponent: -(powers[0]! + powers[1]! + powers[2]!),
        })
      : volume,
    surface,
    surfaces: (stands) => prepareSurfaces(stands, { heights: new Float64Array(vertCount) }),
    holds,
    cut,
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
      // Only a new minimum can be the first row strictly below a share.
      const minima: Uint8Array = new Uint8Array(count);
      let length: number = 1;
      for (let row: number = 1; row < count; ++row)
        if (rows[row]! < rows[minima[length - 1]!]!) minima[length++] = row;
      return (share) => {
        let lo: number = 0;
        let hi: number = length;
        while (lo < hi) {
          const mid: number = (lo + hi) >> 1;
          if (rows[minima[mid]!]! < share) hi = mid;
          else lo = mid + 1;
        }
        if (lo === length) return 180;
        const row: number = minima[lo]!;
        if (row === 0) return 0;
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

/** Endpoint fills need only the projected vertex heights and their extrema. */
interface IVesselProjection {
  readonly heights: Float64Array;
  sweep?: IVesselSweep;
}

function roomForSweep({ corners }: IVesselFaces, heights: Float64Array): IVesselSweep {
  const vertCount: number = heights.length;
  return {
    heights,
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
  normal: IAutoMovieVector3,
  projection: IVesselProjection,
): (share: number) => AutoMovieGeometryVesselContents.ISurface {
  const { vertices, volume } = faces;
  const { heights } = projection;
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
      poly = solveVesselSlab(faces, projection.sweep!, k);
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
    const sweep: IVesselSweep = (projection.sweep ??= roomForSweep(faces, heights));
    if (count === 0) count = sweepVessel(faces, normal, sweep, low, high - low);
    if (count <= 1) return { normal, height: low };

    // The rounding of the sweep can miss the slab by one, which its own cubic tells.
    let k: number = Math.min(
      count - 2,
      searchSorted(sweep.reached, wanted, "left", count - 1),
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
    const u: number = solveSlabCubicRoot(c0, c1, c2, c3, dz, wanted);
    return { normal, height: zLo + u };
  };
}

/**
 * Closed-form root of the monotone slab cubic `c0 + c1*u + c2*u^2 + c3*u^3 = wanted` on `[0, dz]`,
 * followed by safeguarded Newton steps and bisection if their residual remains unresolved.
 */
function solveSlabCubicRoot(
  c0: number,
  c1: number,
  c2: number,
  c3: number,
  dz: number,
  wanted: number,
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
  // The closed form only seeds the search. Accept a residual within
  // the rounding scale of Horner's three products and three additions.
  // Once Newton polishing ends, bisect until the endpoints are adjacent.
  for (let iter: number = 0; ; ++iter) {
    const diff: number = d0 + u * (c1 + u * (c2 + u * c3));
    const terms: number = Math.abs(d0) + u * (Math.abs(c1) +
      u * (Math.abs(c2) + u * Math.abs(c3)));
    if (Math.abs(diff) <= 4 * Number.EPSILON * terms) return u;
    if (diff < 0) lo = u;
    else hi = u;
    const middle: number = lo + (hi - lo) / 2;
    if (middle === lo || middle === hi) return u;
    if (iter < MAX_POLISH_STEPS) {
      const deriv: number = c1 + u * (2 * c2 + 3 * c3 * u);
      const next: number = deriv > 0 ? u - diff / deriv : middle;
      u = next > lo && next < hi ? next : middle;
    } else u = middle;
  }
}

/**
 * Lean what is up toward the Y axis of the vessel by the angle at which a heap still stands. Grain keeps
 * its surface in the vessel up to that angle, and a liquid, whose angle is 0, lies level at once.
 */
function leanFrom(
  { x, y, z }: IAutoMovieVector3,
  repose: number,
): readonly number[] {
  if (repose <= 0) return [x, y, z];
  const tilt: number = Math3.acos(Math.min(1, Math.max(-1, y)));
  const rest: number = Math3.radians(repose);
  const sine: number = Math3.sin(tilt);
  if (sine === 0) return [x, y, z];
  if (tilt <= rest) return UP;
  const own: number = Math3.sin(tilt - rest) / sine;
  const other: number = Math3.sin(rest) / sine;
  return [own * x, own * y + other, own * z];
}
