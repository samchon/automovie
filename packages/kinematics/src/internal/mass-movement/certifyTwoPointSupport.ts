import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { IBearingQuestion } from "./IBearingQuestion";
import { isLimitedContact } from "./isLimitedContact";

/** Inscribed circle factor of the regular friction pyramid (`cos(pi / FRICTION_EDGES)`). */
const PYRAMID_INRADIUS: number = AutoMovieGeometryMath.cos(
  Math.PI / FRICTION_EDGES,
);

/**
 * Analytical closed-form feasibility witness for two distinct unrestricted point contacts.
 *
 * For two distinct corners `p1, p2` with `d = p1 - p2` (`||d|| > 0`), all static-equilibrium
 * force pairs `(f1, f2)` satisfying `f1 + f2 = F` and `(p1 - about) x f1 + (p2 - about) x f2 = M`
 * lie on the exact 1-parameter line:
 *   `f1(alpha) = (M2 x d) / ||d||^2 + alpha * d`,  `f2(alpha) = F - f1(alpha)`
 * where `M2 = M - (p2 - about) x F` (requiring `M2 · d = 0`).
 *
 * Each contact's normal bound and inscribed-pyramid friction cone reduce to a 1D linear or
 * quadratic interval in `alpha`. Returns `true` ONLY when an explicitly constructed `(f1, f2)`
 * passes exact zero-slack 3D force, moment (`posErr <= near`), and inscribed-pyramid cone checks
 * (guaranteeing 100% parity with cold Clarabel feasibility); returns `false` otherwise so the
 * caller falls through cleanly.
 */
export function certifyTwoPointSupport(
  question: IBearingQuestion,
  about: IAutoMovieVector3,
  length: number,
): boolean {
  const { contacts, force, twist, near } = question;
  const size: number = AutoMovieGeometryVector3.length(force);
  const fyAbs: number = Math.abs(force.y);
  if (size <= 0 || fyAbs === 0 || length <= 0) return false;

  const pts: IPointSpec[] = [];
  for (let c: number = 0; c < contacts.length; ++c) {
    const contact = contacts[c]!;
    if (isLimitedContact(contact)) return false;
    for (let k: number = 0; k < contact.corners.length; ++k) {
      if (pts.length >= 2) return false;
      pts.push({
        point: contact.corners[k]!,
        normal: contact.normal,
        friction: contact.friction,
        pull: contact.pull,
      });
    }
  }
  if (pts.length !== 2) return false;

  const c1: IPointSpec = pts[0]!;
  const c2: IPointSpec = pts[1]!;
  const dx: number = c1.point.x - c2.point.x;
  const dy: number = c1.point.y - c2.point.y;
  const dz: number = c1.point.z - c2.point.z;
  const dSq: number = dx * dx + dy * dy + dz * dz;
  if (dSq === 0) return false;

  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(force, 1 / size);
  const targetM: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(along, twist);
  const r2x: number = c2.point.x - about.x;
  const r2y: number = c2.point.y - about.y;
  const r2z: number = c2.point.z - about.z;
  // `M2 = targetM - (p2 - about) x F`
  const m2x: number = targetM.x - (r2y * force.z - r2z * force.y);
  const m2y: number = targetM.y - (r2z * force.x - r2x * force.z);
  const m2z: number = targetM.z - (r2x * force.y - r2y * force.x);

  // `d x f1 = M2` has a solution iff `M2 · d = 0`.
  const invDSq: number = 1 / dSq;
  const f0x: number = (m2y * dz - m2z * dy) * invDSq;
  const f0y: number = (m2z * dx - m2x * dz) * invDSq;
  const f0z: number = (m2x * dy - m2y * dx) * invDSq;
  const g0x: number = force.x - f0x;
  const g0y: number = force.y - f0y;
  const g0z: number = force.z - f0z;

  let lo: number = -Infinity;
  let hi: number = Infinity;

  const tighten = (
    spec: IPointSpec,
    ux: number,
    uy: number,
    uz: number,
    vx: number,
    vy: number,
    vz: number,
  ): boolean => {
    const { normal, friction, pull } = spec;
    if (normal === null || pull === Infinity) return true;
    const held: number = pull ?? 0;
    const un: number = ux * normal.x + uy * normal.y + uz * normal.z;
    const vn: number = vx * normal.x + vy * normal.y + vz * normal.z;
    // Normal bound: `vn * alpha + (un + held) >= 0`.
    const bn: number = un + held;
    if (vn > 0) {
      const bound: number = -bn / vn;
      if (bound > lo) lo = bound;
    } else if (vn < 0) {
      const bound: number = -bn / vn;
      if (bound < hi) hi = bound;
    } else if (bn < 0) {
      return false;
    }
    if (lo > hi) return false;

    if (friction === null || friction === Infinity) return true;
    const mu: number = friction === 0 ? 0 : friction * PYRAMID_INRADIUS;
    const muSq: number = mu * mu;
    // Tangential squared norm minus `mu^2 * (fn + held)^2 <= 0`:
    //   `((v·v) - (1 + mu^2) vn^2) alpha^2 + 2 ((u·v) - un vn - mu^2 bn vn) alpha + ((u·u) - un^2 - mu^2 bn^2) <= 0`
    const vv: number = vx * vx + vy * vy + vz * vz;
    const uv: number = ux * vx + uy * vy + uz * vz;
    const uu: number = ux * ux + uy * uy + uz * uz;
    const qa: number = vv - (1 + muSq) * vn * vn;
    const qb: number = 2 * (uv - un * vn - muSq * bn * vn);
    const qc: number = uu - un * un - muSq * bn * bn;

    if (Math.abs(qa) <= 1e-15 * Math.max(1, vv)) {
      if (qb > 0) {
        const bound: number = -qc / qb;
        if (bound < hi) hi = bound;
      } else if (qb < 0) {
        const bound: number = -qc / qb;
        if (bound > lo) lo = bound;
      } else if (qc > 0) {
        return false;
      }
      return lo <= hi;
    }
    const disc: number = qb * qb - 4 * qa * qc;
    if (qa > 0) {
      if (disc < 0) return false;
      const root: number = Math.sqrt(disc);
      const rLow: number = (-qb - root) / (2 * qa);
      const rHigh: number = (-qb + root) / (2 * qa);
      if (rLow > lo) lo = rLow;
      if (rHigh < hi) hi = rHigh;
      return lo <= hi;
    }
    // `qa < 0`: outside open interval `(rLow, rHigh)` is feasible; keep the side overlapping `[lo, hi]`.
    if (disc <= 0) return true;
    const root: number = Math.sqrt(disc);
    const rLow: number = (-qb + root) / (2 * qa);
    const rHigh: number = (-qb - root) / (2 * qa);
    if (hi <= rLow || lo >= rHigh) return true;
    const leftLen: number = rLow - lo;
    const rightLen: number = hi - rHigh;
    if (leftLen >= rightLen && leftLen >= 0) {
      if (rLow < hi) hi = rLow;
    } else if (rightLen >= 0) {
      if (rHigh > lo) lo = rHigh;
    } else {
      return false;
    }
    return lo <= hi;
  };

  if (!tighten(c1, f0x, f0y, f0z, dx, dy, dz)) return false;
  if (!tighten(c2, g0x, g0y, g0z, -dx, -dy, -dz)) return false;
  if (lo > hi) return false;

  const alpha: number =
    lo > -Infinity && hi < Infinity
      ? 0.5 * (lo + hi)
      : lo > -Infinity
        ? lo
        : hi < Infinity
          ? hi
          : 0;
  // Combining the interval ends can overflow the force along the pair.
  if (AutoMovieGeometryMath.overflowsBinary64(alpha)) return false;

  const f1x: number = f0x + alpha * dx;
  const f1y: number = f0y + alpha * dy;
  const f1z: number = f0z + alpha * dz;
  const f2x: number = g0x - alpha * dx;
  const f2y: number = g0y - alpha * dy;
  const f2z: number = g0z - alpha * dz;

  // Exact zero-slack 3D verification on both corners + unscaled 6D wrench equilibrium.
  if (!verifyCorner(c1, f1x, f1y, f1z) || !verifyCorner(c2, f2x, f2y, f2z))
    return false;

  const sumFx: number = f1x + f2x;
  const sumFy: number = f1y + f2y;
  const sumFz: number = f1z + f2z;
  const r1x: number = c1.point.x - about.x;
  const r1y: number = c1.point.y - about.y;
  const r1z: number = c1.point.z - about.z;
  const sumMx: number = (r1y * f1z - r1z * f1y) + (r2y * f2z - r2z * f2y);
  const sumMy: number = (r1z * f1x - r1x * f1z) + (r2z * f2x - r2x * f2z);
  const sumMz: number = (r1x * f1y - r1y * f1x) + (r2x * f2y - r2y * f2x);

  const forceErr: number = AutoMovieGeometryVector3.distance({ x: sumFx, y: sumFy, z: sumFz }, force);
  const momentErr: number = AutoMovieGeometryVector3.distance(
    { x: sumMx, y: sumMy, z: sumMz },
    targetM,
  );
  // Dimensionless binary64 equilibrium verification ceiling (`1e-11`) paired with exact `near` positional bound.
  const balanced = forceErr <= 1e-11 * size &&
    momentErr <= 1e-11 * size * Math.max(1, length);
  const posErr: number = (momentErr + forceErr * length) / fyAbs;
  return balanced && posErr >= 0 && posErr <= Math.min(near, question.tolerance ?? Infinity);
}

function verifyCorner(
  { normal, friction, pull }: IPointSpec,
  fx: number,
  fy: number,
  fz: number,
): boolean {
  // Reconstructing the corner force can overflow.
  if (
    AutoMovieGeometryMath.overflowsBinary64(fx) ||
    AutoMovieGeometryMath.overflowsBinary64(fy) ||
    AutoMovieGeometryMath.overflowsBinary64(fz)
  )
    return false;
  if (normal === null || pull === Infinity) return true;
  const held: number = pull ?? 0;
  const fn: number = fx * normal.x + fy * normal.y + fz * normal.z;
  const capN: number = fn + held;
  if (capN < 0) return false;
  if (friction === null || friction === Infinity) return true;
  const tx: number = fx - fn * normal.x;
  const ty: number = fy - fn * normal.y;
  const tz: number = fz - fn * normal.z;
  const ft: number = Math.sqrt(tx * tx + ty * ty + tz * tz);
  return friction === 0 ? ft === 0 : ft <= friction * PYRAMID_INRADIUS * capN;
}

interface IPointSpec {
  readonly point: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3 | null;
  readonly friction: number | null;
  readonly pull: number | null;
}
