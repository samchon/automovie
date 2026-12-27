import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath as Math3 } from "../../math/algebra/AutoMovieGeometryMath";
import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { cutBelow } from "./cutBelow";
import { measureBelow } from "./measureBelow";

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
}: AutoMovieGeometryVesselContents.IProps): AutoMovieGeometryVesselContents.IPrepared {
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

  // Pack unique referenced vertices once for fast height sorting in `surface`.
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

  // Scratch buffers reused across `surface` calls.
  const vertHeights: Float64Array = new Float64Array(vertCount);
  const sortedHeights: Float64Array = new Float64Array(vertCount);
  const uniqueHeights: Float64Array = new Float64Array(vertCount);
  const vertRank: Int32Array = new Int32Array(vertCount);
  const da0: Float64Array = new Float64Array(vertCount + 1);
  const da1: Float64Array = new Float64Array(vertCount + 1);
  const da2: Float64Array = new Float64Array(vertCount + 1);
  const da3: Float64Array = new Float64Array(vertCount + 1);

  function surface({
    up,
    share,
    repose = 0,
  }: AutoMovieGeometryVesselContents.IFilling): AutoMovieGeometryVesselContents.ISurface {
    const normal: readonly number[] = leanFrom(up, repose);
    const nx: number = normal[0]!;
    const ny: number = normal[1]!;
    const nz: number = normal[2]!;
    const normalVec: IAutoMovieVector3 = { x: nx, y: ny, z: nz };

    if (vertCount === 0) return { normal: normalVec, height: 0 };

    let low: number = Infinity;
    let high: number = -Infinity;
    for (let v: number = 0; v < vertCount; ++v) {
      const h: number =
        nx * uniqueVerts[3 * v]! +
        ny * uniqueVerts[3 * v + 1]! +
        nz * uniqueVerts[3 * v + 2]!;
      vertHeights[v] = h;
      sortedHeights[v] = h;
      if (h < low) low = h;
      if (h > high) high = h;
    }

    const clamped: number = Math.min(1, Math.max(0, share));
    if (clamped <= 0 || volume === 0 || high <= low) {
      return { normal: normalVec, height: low };
    }
    if (clamped >= 1) {
      return { normal: normalVec, height: high };
    }

    const wanted: number = clamped * volume;
    sortedHeights.sort();
    let uniqueCount: number = 0;
    for (let i: number = 0; i < vertCount; ++i) {
      const h: number = sortedHeights[i]!;
      if (uniqueCount === 0 || h > uniqueHeights[uniqueCount - 1]!) {
        uniqueHeights[uniqueCount++] = h;
      }
    }
    if (uniqueCount <= 1) return { normal: normalVec, height: low };

    // Map each vertex to its unique sorted height rank via binary search.
    for (let v: number = 0; v < vertCount; ++v) {
      const h: number = vertHeights[v]!;
      let lo: number = 0;
      let hi: number = uniqueCount - 1;
      while (lo < hi) {
        const mid: number = (lo + hi) >> 1;
        if (uniqueHeights[mid]! < h) lo = mid + 1;
        else hi = mid;
      }
      vertRank[v] = lo;
    }

    // Single-pass sweep-line over normalized height `s = (h - low) / span in [0, 1]`
    // to locate the unique slab `[uniqueHeights[k], uniqueHeights[k + 1]]` holding `wanted`.
    const span: number = high - low;
    const invSpan: number = 1 / span;
    da0.fill(0, 0, uniqueCount + 1);
    da1.fill(0, 0, uniqueCount + 1);
    da2.fill(0, 0, uniqueCount + 1);
    da3.fill(0, 0, uniqueCount + 1);

    for (let t: number = 0; t < triCount; ++t) {
      const shown: number =
        nx * triNormals[3 * t]! +
        ny * triNormals[3 * t + 1]! +
        nz * triNormals[3 * t + 2]!;
      if (shown === 0) continue;
      let r0: number = vertRank[triVerts[3 * t]!]!;
      let r1: number = vertRank[triVerts[3 * t + 1]!]!;
      let r2: number = vertRank[triVerts[3 * t + 2]!]!;
      if (r0 > r1) {
        const tmp: number = r0;
        r0 = r1;
        r1 = tmp;
      }
      if (r1 > r2) {
        const tmp: number = r1;
        r1 = r2;
        r2 = tmp;
      }
      if (r0 > r1) {
        const tmp: number = r0;
        r0 = r1;
        r1 = tmp;
      }
      const s0: number = (uniqueHeights[r0]! - low) * invSpan;
      const s1: number = (uniqueHeights[r1]! - low) * invSpan;
      const s2: number = (uniqueHeights[r2]! - low) * invSpan;
      const w: number = -shown * span;
      const meanS: number = (s0 + s1 + s2) / 3;

      if (r1 > r0) {
        const k0: number = w / (3 * (s2 - s0) * (s1 - s0));
        const p0: number = -k0 * s0 * s0 * s0;
        const p1: number = 3 * k0 * s0 * s0;
        const p2: number = -3 * k0 * s0;
        const p3: number = k0;
        da0[r0] = da0[r0]! + p0;
        da1[r0] = da1[r0]! + p1;
        da2[r0] = da2[r0]! + p2;
        da3[r0] = da3[r0]! + p3;
        da0[r1] = da0[r1]! - p0;
        da1[r1] = da1[r1]! - p1;
        da2[r1] = da2[r1]! - p2;
        da3[r1] = da3[r1]! - p3;
      }
      if (r2 > r1) {
        const k2: number = -w / (3 * (s2 - s1) * (s2 - s0));
        const p0: number = -w * meanS - k2 * s2 * s2 * s2;
        const p1: number = w + 3 * k2 * s2 * s2;
        const p2: number = -3 * k2 * s2;
        const p3: number = k2;
        da0[r1] = da0[r1]! + p0;
        da1[r1] = da1[r1]! + p1;
        da2[r1] = da2[r1]! + p2;
        da3[r1] = da3[r1]! + p3;
        da0[r2] = da0[r2]! - p0;
        da1[r2] = da1[r2]! - p1;
        da2[r2] = da2[r2]! - p2;
        da3[r2] = da3[r2]! - p3;
      }
      da0[r2] = da0[r2]! - w * meanS;
      da1[r2] = da1[r2]! + w;
    }

    let a0: number = 0;
    let a1: number = 0;
    let a2: number = 0;
    let a3: number = 0;
    let slab: number = uniqueCount - 2;
    for (let k: number = 0; k < uniqueCount - 1; ++k) {
      a0 += da0[k]!;
      a1 += da1[k]!;
      a2 += da2[k]!;
      a3 += da3[k]!;
      const sNext: number = (uniqueHeights[k + 1]! - low) * invSpan;
      const vNext: number = a0 + sNext * (a1 + sNext * (a2 + sNext * a3));
      if (vNext >= wanted) {
        slab = k;
        break;
      }
    }

    // Build exact local-origin cubic `V(u) = c0 + c1*u + c2*u^2 + c3*u^3` on `[zLo, zHi]`
    // (free of global-origin cancellation) and adjust `slab` if sweep roundoff straddled a vertex.
    const solveSlab = (
      k: number,
    ): { c0: number; c1: number; c2: number; c3: number; dz: number; zLo: number } => {
      const zLo: number = uniqueHeights[k]!;
      const zHi: number = uniqueHeights[k + 1]!;
      let c0: number = 0;
      let c1: number = 0;
      let c2: number = 0;
      let c3: number = 0;
      for (let t: number = 0; t < triCount; ++t) {
        const shown: number =
          nx * triNormals[3 * t]! +
          ny * triNormals[3 * t + 1]! +
          nz * triNormals[3 * t + 2]!;
        if (shown === 0) continue;
        let z0: number = vertHeights[triVerts[3 * t]!]!;
        let z1: number = vertHeights[triVerts[3 * t + 1]!]!;
        let z2: number = vertHeights[triVerts[3 * t + 2]!]!;
        if (z0 > z1) {
          const tmp: number = z0;
          z0 = z1;
          z1 = tmp;
        }
        if (z1 > z2) {
          const tmp: number = z1;
          z1 = z2;
          z2 = tmp;
        }
        if (z0 > z1) {
          const tmp: number = z0;
          z0 = z1;
          z1 = tmp;
        }
        if (z0 >= zHi) continue;
        const w: number = -shown;
        if (z2 <= zLo) {
          c0 += w * (zLo - (z0 + z1 + z2) / 3);
          c1 += w;
        } else if (z1 >= zHi) {
          const d: number = zLo - z0;
          const k0: number = w / (3 * (z2 - z0) * (z1 - z0));
          c0 += k0 * d * d * d;
          c1 += 3 * k0 * d * d;
          c2 += 3 * k0 * d;
          c3 += k0;
        } else {
          c0 += w * (zLo - (z0 + z1 + z2) / 3);
          c1 += w;
          const d: number = zLo - z2;
          const k2: number = -w / (3 * (z2 - z1) * (z2 - z0));
          c0 += k2 * d * d * d;
          c1 += 3 * k2 * d * d;
          c2 += 3 * k2 * d;
          c3 += k2;
        }
      }
      return { c0, c1, c2, c3, dz: zHi - zLo, zLo };
    };

    let poly = solveSlab(slab);
    while (slab > 0 && poly.c0 > wanted) {
      --slab;
      poly = solveSlab(slab);
    }
    while (
      slab < uniqueCount - 2 &&
      poly.c0 + poly.dz * (poly.c1 +
        poly.dz * (poly.c2 +
        poly.dz * poly.c3)) < wanted
    ) {
      ++slab;
      poly = solveSlab(slab);
    }

    const { c0, c1, c2, c3, dz, zLo } = poly;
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
    return { normal: normalVec, height: zLo + u };
  }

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
    surface,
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
