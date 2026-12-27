import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath as Math3 } from "../../math/algebra/AutoMovieGeometryMath";
import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { searchSorted } from "../sorted-search/searchSorted";
import type { IVesselFaces } from "./IVesselFaces";
import type { IVesselRoom } from "./IVesselRoom";
import type { IVesselSweep } from "./IVesselSweep";
import { cutBelow } from "./cutBelow";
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
  const plain: Float64Array = new Float64Array(triCount * 9);
  for (let i: number = 0; i < triCount * 3; ++i) {
    const point: number = indices[i]!;
    plain[3 * i] = positions[3 * point]!;
    plain[3 * i + 1] = positions[3 * point + 1]!;
    plain[3 * i + 2] = positions[3 * point + 2]!;
  }
  const signed: number = measureBelow(plain, UP, spanOf(plain, UP)[1]);
  const volume: number = Math.abs(signed);
  // A room that is stated by the faces of its vessel is seen from inside.
  const triangles: Float64Array = new Float64Array(plain.length);
  if (signed >= 0) {
    triangles.set(plain);
  } else {
    for (let at: number = 0; at < plain.length; at += 9) {
      triangles[at] = plain[at]!;
      triangles[at + 1] = plain[at + 1]!;
      triangles[at + 2] = plain[at + 2]!;
      triangles[at + 3] = plain[at + 6]!;
      triangles[at + 4] = plain[at + 7]!;
      triangles[at + 5] = plain[at + 8]!;
      triangles[at + 6] = plain[at + 3]!;
      triangles[at + 7] = plain[at + 4]!;
      triangles[at + 8] = plain[at + 5]!;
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

  // Every call of `surface` writes this anew and has read it before it returns.
  let scratch: IVesselSweep | undefined;

  function holds(up: IAutoMovieVector3, lip: IAutoMovieVector3): number {
    const normal: readonly number[] = [up.x, up.y, up.z];
    const height: number = up.x * lip.x + up.y * lip.y + up.z * lip.z;
    return volume === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, measureBelow(triangles, normal, height) / volume),
        );
  }

  return {
    volume,
    surface: ({ share, ...stands }) =>
      readSurfaces(faces, stands, (scratch ??= roomForSweep(faces)))(share),
    surfaces: (stands) => readSurfaces(faces, stands, roomForSweep(faces)),
    holds,
    cut: ({ normal: { x, y, z }, height }) =>
      cutBelow(triangles, [x, y, z], height),
    tilts: (about, lip) => {
      const count: number = 180 / STEP + 1;
      const rows: Float64Array = new Float64Array(count);
      let monotone: boolean = true;
      for (let row: number = 0; row < count; ++row) {
        const angle: number = Math3.radians(row * STEP);
        // The turn of the vessel turns what is up the other way in its own axes.
        const sine: number = Math3.sin(angle);
        const cosine: number = Math3.cos(angle);
        const along: number = about.y * (1 - cosine);
        const held: number = holds(
          {
            x: about.x * along + sine * about.z,
            y: about.y * along + cosine,
            z: about.z * along - sine * about.x,
          },
          lip,
        );
        rows[row] = held;
        if (row > 0 && held > rows[row - 1]!) monotone = false;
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

/** Maximum safeguarded Newton iterations solving the exact slab cubic `V(u) = wanted`. */
const MAX_NEWTON_STEPS: number = 50;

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
    let lo: number = 0;
    let hi: number = dz;
    let u: number = 0.5 * dz;
    const uTol: number = 1e-14 * Math.max(1, dz);
    const vTol: number = 1e-15 * volume;
    for (let iter: number = 0; iter < MAX_NEWTON_STEPS; ++iter) {
      const val: number = c0 + u * (c1 + u * (c2 + u * c3));
      const diff: number = val - wanted;
      if (Math.abs(diff) <= vTol || hi - lo <= uTol) break;
      if (diff < 0) lo = u;
      else hi = u;
      const deriv: number = c1 + u * (2 * c2 + 3 * c3 * u);
      const next: number = deriv > 0 ? u - diff / deriv : 0.5 * (lo + hi);
      u = next > lo && next < hi ? next : 0.5 * (lo + hi);
    }
    return { normal, height: zLo + u };
  };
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
