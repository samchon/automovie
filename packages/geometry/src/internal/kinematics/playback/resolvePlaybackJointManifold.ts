import type {
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../joint-axes/DEFAULT_JOINT_AXES";
import { normalizeClinicalJointAxes } from "../joint-axes/normalizeClinicalJointAxes";
import type { IPlaybackJointManifold } from "./IPlaybackJointManifold";

/**
 * Derive a joint's exact 0-, 1-, or 2-DOF local rotation manifold from its
 * clinical axes and ROM constraint. Returns `null` for unconstrained 3-DOF
 * joints or non-orthogonal free axes.
 */
export function resolvePlaybackJointManifold(
  axes: IAutoMovieJointAxes | undefined,
  constraint: IAutoMovieJointConstraint | null | undefined,
  restRotation?: IAutoMovieQuaternion,
  reflected: boolean = false,
): IPlaybackJointManifold | null {
  if (!constraint) return null;
  const lockFlex: boolean = isLocked(constraint.flexion);
  const lockAbd: boolean = isLocked(constraint.abduction);
  const lockTwist: boolean = isLocked(constraint.twist);
  if (!lockFlex && !lockAbd && !lockTwist) return null;

  const basis: IAutoMovieJointAxes = normalizeClinicalJointAxes(
    axes ?? DEFAULT_JOINT_AXES,
    "resolvePlaybackJointManifold axes",
  );
  // Composition order matches `prepareAdmitPreparedJointInto`: q1 * q2 * q3.
  const order: 0 | 1 | 2 =
    basis.rotationOrder === "flexion-abduction-twist"
      ? 0
      : basis.twistPlacement === "distal"
        ? 1
        : 2;
  const ordered: readonly [IAutoMovieVector3, boolean][] =
    order === 0
      ? [
          [basis.flexion, lockFlex],
          [basis.abduction, lockAbd],
          [basis.twist, lockTwist],
        ]
      : order === 1
        ? [
            [basis.abduction, lockAbd],
            [basis.flexion, lockFlex],
            [basis.twist, lockTwist],
          ]
        : [
            [basis.twist, lockTwist],
            [basis.abduction, lockAbd],
            [basis.flexion, lockFlex],
          ];

  const free: IAutoMovieVector3[] = [];
  for (const [axis, locked] of ordered)
    if (!locked) free.push(mapAxis(axis, reflected));

  let ux: number, uy: number, uz: number;
  let vx: number, vy: number, vz: number;
  let wx: number, wy: number, wz: number;
  const dof: 0 | 1 | 2 = free.length as 0 | 1 | 2;

  if (dof === 2) {
    const u = free[0]!;
    const v = free[1]!;
    const dot: number = u.x * v.x + u.y * v.y + u.z * v.z;
    if (Math.abs(dot) > 1e-6) return null;
    ux = u.x;
    uy = u.y;
    uz = u.z;
    vx = v.x;
    vy = v.y;
    vz = v.z;
    const cx: number = uy * vz - uz * vy;
    const cy: number = uz * vx - ux * vz;
    const cz: number = ux * vy - uy * vx;
    const cLen: number = Math.hypot(cx, cy, cz);
    if (cLen <= 1e-6) return null;
    wx = cx / cLen;
    wy = cy / cLen;
    wz = cz / cLen;
  } else if (dof === 1) {
    const u = free[0]!;
    ux = u.x;
    uy = u.y;
    uz = u.z;
    // Choose a deterministic orthonormal completion (v, w = u × v).
    const ax: number = Math.abs(ux) < 0.9 ? 1 : 0;
    const ay: number = Math.abs(ux) < 0.9 ? 0 : 1;
    const az: number = 0;
    const px: number = uy * az - uz * ay;
    const py: number = uz * ax - ux * az;
    const pz: number = ux * ay - uy * ax;
    const pLen: number = Math.hypot(px, py, pz) || 1;
    vx = px / pLen;
    vy = py / pLen;
    vz = pz / pLen;
    wx = uy * vz - uz * vy;
    wy = uz * vx - ux * vz;
    wz = ux * vy - uy * vx;
  } else {
    ux = 1;
    uy = 0;
    uz = 0;
    vx = 0;
    vy = 1;
    vz = 0;
    wx = 0;
    wy = 0;
    wz = 1;
  }

  let rest: IAutoMovieQuaternion | undefined;
  let undoRest: IAutoMovieQuaternion | undefined;
  if (restRotation && !isIdentityQuaternion(restRotation)) {
    rest = mapQuaternion(restRotation, reflected);
    undoRest = { x: -rest.x, y: -rest.y, z: -rest.z, w: rest.w };
  }

  return {
    dof,
    ux,
    uy,
    uz,
    vx,
    vy,
    vz,
    wx,
    wy,
    wz,
    ...(rest !== undefined && { rest, undoRest }),
  };
}

function isLocked(
  range: { readonly min: number; readonly max: number } | null,
): boolean {
  return range === null || (range.min === 0 && range.max === 0);
}

/** Conjugate an axial unit vector into Human's X/Z-reflected display frame. */
function mapAxis(
  axis: IAutoMovieVector3,
  reflected: boolean,
): IAutoMovieVector3 {
  return reflected ? { x: -axis.z, y: -axis.y, z: -axis.x } : axis;
}

/** Conjugate a unit quaternion into Human's X/Z-reflected display frame. */
function mapQuaternion(
  q: IAutoMovieQuaternion,
  reflected: boolean,
): IAutoMovieQuaternion {
  const len: number = Math.hypot(q.x, q.y, q.z, q.w) || 1;
  const x: number = q.x / len;
  const y: number = q.y / len;
  const z: number = q.z / len;
  const w: number = q.w / len;
  return reflected ? { x: -z, y: -y, z: -x, w } : { x, y, z, w };
}

function isIdentityQuaternion(q: IAutoMovieQuaternion): boolean {
  return Math.abs(q.x) <= 1e-12 &&
    Math.abs(q.y) <= 1e-12 &&
    Math.abs(q.z) <= 1e-12 &&
    Math.abs(Math.abs(q.w) - 1) <= 1e-12;
}
