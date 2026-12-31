import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import type { IMultiLevelGroup } from "./IMultiLevelGroup";
import { boundLoadPlaces } from "./boundLoadPlaces";
import { measureRegionReserve } from "./measureRegionReserve";

/** Rounding of a place that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Certify feasibility (`reserve >= 0`) of a load over unrestricted plain upward contacts
 * distributed across multiple heights without solving an LP, by explicitly constructing
 * and verifying a 3D corner-force assignment in the original unscaled frame.
 *
 * When every contact in a chosen multi-level subset allows zero force and contains `push`
 * strictly within its own 3D friction cone, projecting each corner `p_i` along `push` to
 * `about.y` maps convex combinations `f_i = alpha_i * push` (`alpha_i >= 0, sum alpha_i = 1`)
 * onto the 2D convex hull of the projected corners with identically zero overturning moment.
 * Any residual yaw twist about the vertical through the load line is absorbed by zero-sum
 * horizontal friction couples within each constant-height level (`sum_{i in L} df_i = 0`),
 * which contribute zero net force and zero overturning moment regardless of level heights.
 *
 * Returns `true` ONLY when the explicitly constructed 3D corner forces satisfy exact 3D
 * force equilibrium, exact 3D moment equilibrium (with induced positional error `<= near`),
 * and every corner's exact unscaled 3D round friction cone with zero slack; returns `false`
 * otherwise so the caller falls through to the full 3D solver.
 */
export function certifyMultiLevelSupport(
  levels: readonly IMultiLevelGroup[],
  push: IAutoMovieVector3,
  turn: IAutoMovieVector3,
  about: IAutoMovieVector3,
): boolean {
  const py: number = push.y;
  if (py <= 0) return false;
  const pushLen: number = Math.sqrt(
    push.x * push.x + py * py + push.z * push.z,
  );
  // Squaring a force component can overflow.
  if (pushLen === 0 || pushLen === Infinity) return false;

  const lean: number = AutoMovieGeometryMath.hypot(push.x, push.z);
  const placeX: number = about.x + turn.z / py;
  const placeZ: number = about.z - turn.x / py;
  const twistY: number = turn.y + (turn.x * push.x + turn.z * push.z) / py;
  // Reconstructing the force or its point of application can overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(placeX) ||
    AutoMovieGeometryMath.overflowsBinary64(placeZ) ||
    AutoMovieGeometryMath.overflowsBinary64(twistY)
  )
    return false;

  const corners: IProjectedCorner[] = [];
  const levelCornerCounts: number[] = [];
  let maxCoord: number = Math.max(
    AutoMovieGeometryVector3.length(about),
    AutoMovieGeometryMath.hypot(placeX, placeZ),
  );
  let maxArm: number = 0;

  for (let l: number = 0; l < levels.length; ++l) {
    const group: IMultiLevelGroup = levels[l]!;
    const activeLevelIdx: number = levelCornerCounts.length;
    let countInLevel: number = 0;
    for (let cIdx: number = 0; cIdx < group.contacts.length; ++cIdx) {
      const contact: IMultiLevelGroup.IContact = group.contacts[cIdx]!;
      const { normal, friction } = contact;
      const fn: number =
        push.x * normal.x + py * normal.y + push.z * normal.z;
      if (fn <= 0) continue;
      const tx: number = push.x - fn * normal.x;
      const ty: number = py - fn * normal.y;
      const tz: number = push.z - fn * normal.z;
      const ft: number = Math.sqrt(tx * tx + ty * ty + tz * tz);
      const fits = friction === 0
        ? ft === 0
        : ft <= friction * fn * (1 - ROUNDING);
      if (!fits) continue;
      for (let k: number = 0; k < contact.corners.length; ++k) {
        const corner: IAutoMovieVector3 = contact.corners[k]!;
        const rise: number = (about.y - corner.y) / py;
        const qx: number = corner.x + rise * push.x;
        const qz: number = corner.z + rise * push.z;
        // Reconstructing the force or its point of application can overflow.
        if (
          AutoMovieGeometryMath.overflowsBinary64(qx) ||
          AutoMovieGeometryMath.overflowsBinary64(qz)
        )
          return false;
        const cLen: number = AutoMovieGeometryVector3.length(corner);
        const qLen: number = AutoMovieGeometryMath.hypot(qx, qz);
        const arm: number = AutoMovieGeometryVector3.distance(corner, about);
        if (cLen > maxCoord) maxCoord = cLen;
        if (qLen > maxCoord) maxCoord = qLen;
        if (arm > maxArm) maxArm = arm;
        corners.push({
          corner,
          qx,
          qz,
          normal,
          friction,
          level: activeLevelIdx,
        });
        ++countInLevel;
      }
    }
    if (countInLevel > 0) levelCornerCounts.push(countInLevel);
  }

  const activeLevels: number = levelCornerCounts.length;
  const totalCorners: number = corners.length;
  if (activeLevels < 2 || totalCorners === 0) return false;

  const near: number = ROUNDING * Math.max(1, maxCoord);
  const projectedPlaces: ILoadPlace[] = new Array<ILoadPlace>(totalCorners);
  for (let i: number = 0; i < totalCorners; ++i) {
    const c: IProjectedCorner = corners[i]!;
    projectedPlaces[i] = { x: c.qx, z: c.qz, bearers: [i] };
  }
  const region: ILoadRegion = boundLoadPlaces(projectedPlaces, near);
  if (
    !region.bears ||
    measureRegionReserve(region, { x: placeX, z: placeZ }, 0).reserve < 0
  )
    return false;

  // Compute uniform-across-levels base weights so an interior triangle fan distributes
  // load across all active levels, maximizing zero-overturning per-level yaw couple capacity.
  const baseWeights: Float64Array = new Float64Array(totalCorners);
  let cAllX: number = 0;
  let cAllZ: number = 0;
  for (let i: number = 0; i < totalCorners; ++i) {
    const c: IProjectedCorner = corners[i]!;
    const w: number = 1 / (activeLevels * levelCornerCounts[c.level]!);
    baseWeights[i] = w;
    cAllX += w * c.qx;
    cAllZ += w * c.qz;
  }

  const alpha: Float64Array = new Float64Array(totalCorners);
  const hull: readonly ILoadPlace[] = region.corners;
  let foundWeights: boolean = false;

  if (hull.length === 1) {
    alpha[hull[0]!.bearers[0]!] = 1;
    foundWeights = true;
  } else if (hull.length === 2) {
    const a: ILoadPlace = hull[0]!;
    const b: ILoadPlace = hull[1]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const lenSq: number = dx * dx + dz * dz;
    if (lenSq > 0) {
      const t: number = Math.max(
        0,
        Math.min(1, ((placeX - a.x) * dx + (placeZ - a.z) * dz) / lenSq),
      );
      alpha[a.bearers[0]!] = 1 - t;
      alpha[b.bearers[0]!] = t;
      foundWeights = true;
    }
  } else if (hull.length >= 3) {
    // First try fanning triangles from `cAll` to consecutive hull edges so `alpha` stays well spread across levels.
    for (let i: number = 0; i < hull.length; ++i) {
      const a: ILoadPlace = hull[i]!;
      const b: ILoadPlace = hull[(i + 1) % hull.length]!;
      const bary = triangleBarycentric(
        cAllX,
        cAllZ,
        a.x,
        a.z,
        b.x,
        b.z,
        placeX,
        placeZ,
      );
      if (bary === null) continue;
      const [u, v, w] = bary;
      for (let j: number = 0; j < totalCorners; ++j)
        alpha[j] = u * baseWeights[j]!;
      alpha[a.bearers[0]!] = alpha[a.bearers[0]!]! + v;
      alpha[b.bearers[0]!] = alpha[b.bearers[0]!]! + w;
      foundWeights = true;
      break;
    }
    // Fallback: fan from hull vertex 0 if `cAll` lay on a degenerate boundary edge.
    if (!foundWeights) {
      const v0: ILoadPlace = hull[0]!;
      for (let i: number = 1; i < hull.length - 1; ++i) {
        const a: ILoadPlace = hull[i]!;
        const b: ILoadPlace = hull[i + 1]!;
        const bary = triangleBarycentric(
          v0.x,
          v0.z,
          a.x,
          a.z,
          b.x,
          b.z,
          placeX,
          placeZ,
        );
        if (bary === null) continue;
        const [u, v, w] = bary;
        alpha[v0.bearers[0]!] = u;
        alpha[a.bearers[0]!] = v;
        alpha[b.bearers[0]!] = w;
        foundWeights = true;
        break;
      }
    }
  }
  if (!foundWeights) return false;

  // Base corner forces: `f_i = alpha_i * push`.
  const fx: Float64Array = new Float64Array(totalCorners);
  const fy: Float64Array = new Float64Array(totalCorners);
  const fz: Float64Array = new Float64Array(totalCorners);
  for (let i: number = 0; i < totalCorners; ++i) {
    const a: number = alpha[i]!;
    fx[i] = a * push.x;
    fy[i] = a * py;
    fz[i] = a * push.z;
  }

  // Absorb residual pure yaw twist `twistY` via zero-sum horizontal friction couples within each level.
  if (Math.abs(twistY) > 0) {
    const levelWeight: Float64Array = new Float64Array(activeLevels);
    const levelCx: Float64Array = new Float64Array(activeLevels);
    const levelCz: Float64Array = new Float64Array(activeLevels);
    const levelMinMu: Float64Array = new Float64Array(activeLevels).fill(
      Infinity,
    );
    for (let i: number = 0; i < totalCorners; ++i) {
      const a: number = alpha[i]!;
      if (a <= 0) continue;
      const c: IProjectedCorner = corners[i]!;
      const lv: number = c.level;
      levelWeight[lv] = levelWeight[lv]! + a;
      levelCx[lv] = levelCx[lv]! + a * c.corner.x;
      levelCz[lv] = levelCz[lv]! + a * c.corner.z;
      if (c.friction < levelMinMu[lv]!) levelMinMu[lv] = c.friction;
    }
    const levelR: Float64Array = new Float64Array(activeLevels);
    const levelI: Float64Array = new Float64Array(activeLevels);
    for (let lv: number = 0; lv < activeLevels; ++lv) {
      const w: number = levelWeight[lv]!;
      if (w <= 0) continue;
      levelCx[lv] = levelCx[lv]! / w;
      levelCz[lv] = levelCz[lv]! / w;
    }
    for (let i: number = 0; i < totalCorners; ++i) {
      const a: number = alpha[i]!;
      if (a <= 0) continue;
      const c: IProjectedCorner = corners[i]!;
      const lv: number = c.level;
      const rx: number = c.corner.x - levelCx[lv]!;
      const rz: number = c.corner.z - levelCz[lv]!;
      const rSq: number = rx * rx + rz * rz;
      const r: number = Math.sqrt(rSq);
      if (r > levelR[lv]!) levelR[lv] = r;
      levelI[lv] = levelI[lv]! + a * rSq;
    }
    const levelHeadroom: Float64Array = new Float64Array(activeLevels);
    let totalCap: number = 0;
    for (let lv: number = 0; lv < activeLevels; ++lv) {
      const r: number = levelR[lv]!;
      if (r <= 0 || levelWeight[lv]! <= 0) continue;
      const headroom: number = levelMinMu[lv]! * py - lean;
      if (headroom <= 0) continue;
      levelHeadroom[lv] = headroom;
      totalCap += (headroom / r) * levelI[lv]!;
    }
    if (totalCap <= 0 || Math.abs(twistY) > totalCap) return false;
    // `(rx, 0, rz) x (-rz, 0, rx) = (0, -(rx^2 + rz^2), 0)`, so `beta = -twistY / totalCap` yields `+twistY`.
    const beta: number = -twistY / totalCap;
    for (let i: number = 0; i < totalCorners; ++i) {
      const a: number = alpha[i]!;
      if (a <= 0) continue;
      const c: IProjectedCorner = corners[i]!;
      const lv: number = c.level;
      const headroom: number = levelHeadroom[lv]!;
      if (headroom <= 0) continue;
      const scale: number = (beta * headroom * a) / levelR[lv]!;
      const rx: number = c.corner.x - levelCx[lv]!;
      const rz: number = c.corner.z - levelCz[lv]!;
      fx[i] = fx[i]! - scale * rz;
      fz[i] = fz[i]! + scale * rx;
    }
  }

  // Exact zero-slack 3D verification: friction cone at every corner + unscaled 6D wrench equilibrium.
  let sumFx: number = 0;
  let sumFy: number = 0;
  let sumFz: number = 0;
  let sumMx: number = 0;
  let sumMy: number = 0;
  let sumMz: number = 0;
  for (let i: number = 0; i < totalCorners; ++i) {
    const cx: number = fx[i]!;
    const cy: number = fy[i]!;
    const cz: number = fz[i]!;
    // Reconstructing the force or its point of application can overflow.
    if (
      AutoMovieGeometryMath.overflowsBinary64(cx) ||
      AutoMovieGeometryMath.overflowsBinary64(cy) ||
      AutoMovieGeometryMath.overflowsBinary64(cz)
    )
      return false;
    const { corner, normal, friction } = corners[i]!;
    const fn: number = cx * normal.x + cy * normal.y + cz * normal.z;
    if (fn < 0) return false;
    const tx: number = cx - fn * normal.x;
    const ty: number = cy - fn * normal.y;
    const tz: number = cz - fn * normal.z;
    const ft: number = Math.sqrt(tx * tx + ty * ty + tz * tz);
    const fits = friction === 0 ? ft === 0 : ft <= friction * fn;
    if (!fits) return false;
    sumFx += cx;
    sumFy += cy;
    sumFz += cz;
    const ax: number = corner.x - about.x;
    const ay: number = corner.y - about.y;
    const az: number = corner.z - about.z;
    sumMx += ay * cz - az * cy;
    sumMy += az * cx - ax * cz;
    sumMz += ax * cy - ay * cx;
  }

  const forceErr: number = AutoMovieGeometryVector3.distance({ x: sumFx, y: sumFy, z: sumFz }, push);
  const momentErr: number = AutoMovieGeometryVector3.distance({ x: sumMx, y: sumMy, z: sumMz }, turn);
  const lever: number = Math.max(1, maxArm);
  // Dimensionless binary64 equilibrium verification ceiling (`1e-11`) paired with exact `near` positional bound.
  const balanced = forceErr <= 1e-11 * pushLen &&
    momentErr <= 1e-11 * pushLen * lever;
  const posErr: number = (momentErr + forceErr * lever) / py;
  return balanced && posErr >= 0 && posErr <= near;
}

/** Dimensionless simplex-barycentric rounding floor when locating an interior point in a fan triangle. */
const BARYCENTRIC_FLOOR: number = -1e-12;

function triangleBarycentric(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  px: number,
  pz: number,
): readonly [number, number, number] | null {
  const v0x: number = bx - ax;
  const v0z: number = bz - az;
  const v1x: number = cx - ax;
  const v1z: number = cz - az;
  const denom: number = v0x * v1z - v1x * v0z;
  if (denom === 0) return null;
  const v2x: number = px - ax;
  const v2z: number = pz - az;
  const v: number = (v2x * v1z - v1x * v2z) / denom;
  const w: number = (v0x * v2z - v2x * v0z) / denom;
  const u: number = 1 - v - w;
  if (
    u < BARYCENTRIC_FLOOR ||
    v < BARYCENTRIC_FLOOR ||
    w < BARYCENTRIC_FLOOR
  )
    return null;
  const cu: number = u > 0 ? u : 0;
  const cv: number = v > 0 ? v : 0;
  const cw: number = w > 0 ? w : 0;
  const sum: number = cu + cv + cw;
  if (sum <= 0) return null;
  return [cu / sum, cv / sum, cw / sum];
}

interface IProjectedCorner {
  readonly corner: IAutoMovieVector3;
  readonly qx: number;
  readonly qz: number;
  readonly normal: IAutoMovieVector3;
  readonly friction: number;
  readonly level: number;
}
