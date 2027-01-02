import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sweepFrames } from "../tree-sweep/sweepFrames";

const RAD: number = Math.PI / 180;
const DEG: number = 180 / Math.PI;
const IDENTITY_ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO_VEC: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function composeTf(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return AutoMovieGeometryRigidTransform.prepareCompose(a)(b);
}

/**
 * Closed-form offset Aim IK solver for a single articulated rig link.
 *
 * Computes the exact local link rotation so that a ray originating at a local
 * `offset` point in local `forward` direction passes through a world `target`
 * position, while aligning local `up` toward a world `poleVector` (with optional
 * roll `twistRad` and blend `weight`). Projects the resulting rotation onto the
 * link's declared `"axes"` or `"ball"` rig joint within declared limits and
 * verifies the achieved ray direction by direct forward kinematics.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation/blob/master/src/animation/runtime/ik_aim_job.cc): closed-form offset aim IK (`ComputeOffsettedForward`, `IKAimJob::Run`).
 */
export function solveAimIK(
  rig: IAutoMovieResolvedRig,
  root: IAutoMovieRigidTransform,
  values: Float64Array,
  request: solveAimIK.IRequest,
): solveAimIK.IResult {
  const link: number = request.link;
  const linkPath: readonly number[] = pathFromRoot(rig, link);
  const currentFrames: Float64Array = sweepChain(rig, root, values, linkPath);
  const currentLink: IAutoMovieRigidTransform = readLinkFrame(currentFrames, link);
  const offset: IAutoMovieVector3 = request.offset ?? ZERO_VEC;
  const forward: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(request.forward);
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(request.up);
  const poleVector: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(request.poleVector);

  const solved: solveAimIK.ICorrection = solveAimIK.computeCorrection({
    linkFrame: currentLink,
    target: request.target,
    forward,
    up,
    poleVector,
    offset,
    ...(request.twistRad !== undefined ? { twistRad: request.twistRad } : {}),
    ...(request.weight !== undefined ? { weight: request.weight } : {}),
  });

  if (solved.reached) {
    const desiredWorldRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(currentLink.rotation, solved.correction),
    );
    const parentLink: number = rig.links[link]!.parent;
    const parentFrame: IAutoMovieRigidTransform = parentLink >= 0
      ? readLinkFrame(currentFrames, parentLink)
      : root;
    const jointFrame: IAutoMovieRigidTransform = rig.links[link]!.joint >= 0
      ? rig.rig.joints![rig.links[link]!.joint]!.frame
      : { position: ZERO_VEC, rotation: IDENTITY_ROTATION };
    const mount: IAutoMovieRigidTransform = composeTf(parentFrame, jointFrame);
    const relRot: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.inverse(mount.rotation),
        desiredWorldRot,
      ),
    );
    writeJointRotation(rig, link, relRot, values, request.coupledFollowers);
  }

  if (request.skipVerify === true) {
    const desiredWorldRot: IAutoMovieQuaternion = solved.reached
      ? AutoMovieGeometryQuaternion.normalize(
          AutoMovieGeometryQuaternion.multiply(currentLink.rotation, solved.correction),
        )
      : currentLink.rotation;
    const siteWorld: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      currentLink.position,
      rotateVec(desiredWorldRot, offset),
    );
    const achievedForward: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      rotateVec(desiredWorldRot, forward),
    );
    return {
      reached: solved.reached,
      correction: solved.correction,
      achievedLink: { position: currentLink.position, rotation: desiredWorldRot },
      achievedSite: siteWorld,
      achievedForward,
      angleErrorRad: 0,
    };
  }

  // Independently verify achieved aim ray error via direct forward kinematics.
  const finalFrames: Float64Array = sweepChain(rig, root, values, linkPath);
  const achievedLink: IAutoMovieRigidTransform = readLinkFrame(finalFrames, link);
  const siteWorld: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    achievedLink.position,
    rotateVec(achievedLink.rotation, offset),
  );
  const achievedForward: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    rotateVec(achievedLink.rotation, forward),
  );
  const toTarget: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    request.target,
    siteWorld,
  );
  const toTargetLen: number = AutoMovieGeometryVector3.length(toTarget);
  const angleErrorRad: number = toTargetLen > 1e-12
    ? AutoMovieGeometryMath.acos(
        clamp(
          AutoMovieGeometryVector3.dot(
            achievedForward,
            AutoMovieGeometryVector3.scale(toTarget, 1 / toTargetLen),
          ),
          -1,
          1,
        ),
      )
    : 0;

  return {
    reached: solved.reached,
    correction: solved.correction,
    achievedLink,
    achievedSite: siteWorld,
    achievedForward,
    angleErrorRad,
  };
}

export namespace solveAimIK {
  /** Input to the pure closed-form offset aim solver in world coordinates. */
  export interface ICorrectionInput {
    /** Current world rigid transform of the rotating link. */
    readonly linkFrame: IAutoMovieRigidTransform;
    /** Target world position to aim at. */
    readonly target: IAutoMovieVector3;
    /** Unit aim axis in link-local coordinates. */
    readonly forward: IAutoMovieVector3;
    /** Unit up axis in link-local coordinates (aligned toward `poleVector`). */
    readonly up: IAutoMovieVector3;
    /** World-space reference up / pole direction. */
    readonly poleVector: IAutoMovieVector3;
    /** Optional offset origin of the aim ray in link-local coordinates (default zero). */
    readonly offset?: IAutoMovieVector3;
    /** Optional roll twist around the aim target ray in radians (default 0). */
    readonly twistRad?: number;
    /** Optional blend weight in `[0, 1]` (default 1). */
    readonly weight?: number;
  }

  /** Local rotation delta computed by closed-form offset Aim IK. */
  export interface ICorrection {
    /** Whether the target lies outside the unreachable inner cylinder of radius `|offset_perp|`. */
    readonly reached: boolean;
    /** Link-local post-multiplication quaternion (`R_new = R_link * correction`). */
    readonly correction: IAutoMovieQuaternion;
  }

  /** Request to solve Aim IK directly onto a rig link's joint coordinates. */
  export interface IRequest {
    /** Link index in `rig.links` whose joint coordinates are solved. */
    readonly link: number;
    /** Target world position to aim at. */
    readonly target: IAutoMovieVector3;
    /** Aim axis in link-local coordinates. */
    readonly forward: IAutoMovieVector3;
    /** Up axis in link-local coordinates. */
    readonly up: IAutoMovieVector3;
    /** World-space pole vector for bank alignment. */
    readonly poleVector: IAutoMovieVector3;
    /** Optional offset origin of the aim ray in link-local coordinates. */
    readonly offset?: IAutoMovieVector3;
    /** Optional roll twist around the aim axis in radians. */
    readonly twistRad?: number;
    /** Optional blend weight in `[0, 1]`. */
    readonly weight?: number;
    /** Optional set of coupled follower coordinate indices to leave untouched. */
    readonly coupledFollowers?: ReadonlySet<number>;
    /** When true, skip the trailing FK verification sweep (for internal curve fitting). */
    readonly skipVerify?: boolean;
  }

  /** Forward-kinematic verification of the Aim IK solve. */
  export interface IResult {
    readonly reached: boolean;
    readonly correction: IAutoMovieQuaternion;
    readonly achievedLink: IAutoMovieRigidTransform;
    readonly achievedSite: IAutoMovieVector3;
    readonly achievedForward: IAutoMovieVector3;
    readonly angleErrorRad: number;
  }

  /**
   * Compute the offset-adjusted forward vector in link-local space (`ozz-animation`
   * `ComputeOffsettedForward`). Returns `null` when the target falls inside the
   * unreachable inner sphere of radius equal to the perpendicular offset component.
   */
  export function computeOffsettedForward(
    forward: IAutoMovieVector3,
    offset: IAutoMovieVector3,
    targetLocal: IAutoMovieVector3,
  ): IAutoMovieVector3 | null {
    const aoLen: number = AutoMovieGeometryVector3.dot(forward, offset);
    const offsetLenSq: number = AutoMovieGeometryVector3.dot(offset, offset);
    const acLenSq: number = Math.max(0, offsetLenSq - aoLen * aoLen);
    const rSq: number = AutoMovieGeometryVector3.dot(targetLocal, targetLocal);
    if (acLenSq > rSq) return null;
    const aiLen: number = Math.sqrt(Math.max(0, rSq - acLenSq));
    const scale: number = aiLen - aoLen;
    return {
      x: offset.x + forward.x * scale,
      y: offset.y + forward.y * scale,
      z: offset.z + forward.z * scale,
    };
  }

  /**
   * Compute the closed-form local rotation correction aligning an offset aim ray
   * onto `target` with bank aligned to `poleVector`.
   */
  export function computeCorrection(input: ICorrectionInput): ICorrection {
    const forward: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(input.forward);
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(input.up);
    const offset: IAutoMovieVector3 = input.offset ?? ZERO_VEC;
    const invLink: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(input.linkFrame);
    const targetLocal: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      invLink.position,
      rotateVec(invLink.rotation, input.target),
    );
    const targetLenSq: number = AutoMovieGeometryVector3.dot(targetLocal, targetLocal);
    const offsetted: IAutoMovieVector3 | null = computeOffsettedForward(
      forward,
      offset,
      targetLocal,
    );
    if (offsetted === null || targetLenSq <= 1e-18) {
      return { reached: false, correction: IDENTITY_ROTATION };
    }
    const offsettedLen: number = AutoMovieGeometryVector3.length(offsetted);
    const targetLen: number = Math.sqrt(targetLenSq);
    if (offsettedLen <= 1e-12 || targetLen <= 1e-12) {
      return { reached: false, correction: IDENTITY_ROTATION };
    }
    const offsettedUnit: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(offsetted, 1 / offsettedLen);
    const targetUnit: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(targetLocal, 1 / targetLen);

    // 1. Rotate offsetted forward ray onto target direction.
    const aimRot: IAutoMovieQuaternion = shortestArcQuaternion(offsettedUnit, targetUnit);

    // 2. Align rotated up axis toward world pole vector about targetUnit.
    const correctedUp: IAutoMovieVector3 = rotateVec(aimRot, up);
    const poleLocal: IAutoMovieVector3 = rotateVec(invLink.rotation, input.poleVector);
    const refNormal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(poleLocal, targetLocal);
    const jointNormal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(correctedUp, targetLocal);
    const refLen: number = AutoMovieGeometryVector3.length(refNormal);
    const jointLen: number = AutoMovieGeometryVector3.length(jointNormal);

    let planeRot: IAutoMovieQuaternion = IDENTITY_ROTATION;
    if (refLen > 1e-9 && jointLen > 1e-9) {
      const refUnit: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(refNormal, 1 / refLen);
      const jointUnit: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(jointNormal, 1 / jointLen);
      const cosAngle: number = clamp(AutoMovieGeometryVector3.dot(jointUnit, refUnit), -1, 1);
      const sign: number = AutoMovieGeometryVector3.dot(refNormal, correctedUp) < 0 ? -1 : 1;
      const halfAngle: number = 0.5 * AutoMovieGeometryMath.acos(cosAngle);
      const sinHalf: number = AutoMovieGeometryMath.sin(halfAngle) * sign;
      const cosHalf: number = AutoMovieGeometryMath.cos(halfAngle);
      planeRot = AutoMovieGeometryQuaternion.normalize({
        x: targetUnit.x * sinHalf,
        y: targetUnit.y * sinHalf,
        z: targetUnit.z * sinHalf,
        w: cosHalf,
      });
    }

    // 3. Apply optional twist about the target ray.
    let combined: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(planeRot, aimRot);
    const twistRad: number = input.twistRad ?? 0;
    if (twistRad !== 0) {
      const halfTwist: number = 0.5 * twistRad;
      const sinT: number = AutoMovieGeometryMath.sin(halfTwist);
      const cosT: number = AutoMovieGeometryMath.cos(halfTwist);
      const twistQ: IAutoMovieQuaternion = {
        x: targetUnit.x * sinT,
        y: targetUnit.y * sinT,
        z: targetUnit.z * sinT,
        w: cosT,
      };
      combined = AutoMovieGeometryQuaternion.multiply(twistQ, combined);
    }

    // 4. Shortest hemisphere and optional blend weight via NLerp from identity.
    const hemiSign: number = combined.w < 0 ? -1 : 1;
    const shortest: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize({
      x: hemiSign * combined.x,
      y: hemiSign * combined.y,
      z: hemiSign * combined.z,
      w: hemiSign * combined.w,
    });
    const weight: number = input.weight === undefined ? 1 : clamp(input.weight, 0, 1);
    if (weight <= 0) return { reached: true, correction: IDENTITY_ROTATION };
    const correction: IAutoMovieQuaternion = weight < 1
      ? AutoMovieGeometryQuaternion.normalize({
          x: weight * shortest.x,
          y: weight * shortest.y,
          z: weight * shortest.z,
          w: (1 - weight) + weight * shortest.w,
        })
      : shortest;
    return { reached: true, correction };
  }
}

function pathFromRoot(rig: IAutoMovieResolvedRig, leaf: number): readonly number[] {
  const rev: number[] = [];
  for (let cur: number = leaf; cur >= 0; cur = rig.links[cur]!.parent) rev.push(cur);
  rev.reverse();
  return rev;
}

function sweepChain(
  rig: IAutoMovieResolvedRig,
  root: IAutoMovieRigidTransform,
  values: Float64Array,
  chain: readonly number[],
): Float64Array {
  return sweepFrames(
    rig,
    { body: 0, root, values, velocity: null, rates: null },
    null,
    false,
    false,
    chain,
  ).frames;
}

function readLinkFrame(frames: Float64Array, link: number): IAutoMovieRigidTransform {
  const o: number = 7 * link;
  return {
    position: { x: frames[o]!, y: frames[o + 1]!, z: frames[o + 2]! },
    rotation: { x: frames[o + 3]!, y: frames[o + 4]!, z: frames[o + 5]!, w: frames[o + 6]! },
  };
}

function writeJointRotation(
  rig: IAutoMovieResolvedRig,
  link: number,
  rawTarget: IAutoMovieQuaternion,
  values: Float64Array,
  coupledFollowers?: ReadonlySet<number>,
): void {
  const meta = rig.links[link]!;
  if (meta.count === 0) return;
  const hemiSign: number = rawTarget.w < 0 ? -1 : 1;
  const target: IAutoMovieQuaternion = {
    x: hemiSign * rawTarget.x,
    y: hemiSign * rawTarget.y,
    z: hemiSign * rawTarget.z,
    w: hemiSign * rawTarget.w,
  };
  const joint: IAutoMovieRigJoint = rig.rig.joints![meta.joint]!;
  if (joint.motion.type === "ball") {
    const { axis, side } = joint.motion;
    const cross: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(axis, side);
    const dotA: number = target.x * axis.x + target.y * axis.y + target.z * axis.z;
    const twLen: number = Math.sqrt(dotA * dotA + target.w * target.w);
    const twistQ: IAutoMovieQuaternion = twLen > 1e-9
      ? {
          x: (dotA * axis.x) / twLen,
          y: (dotA * axis.y) / twLen,
          z: (dotA * axis.z) / twLen,
          w: target.w / twLen,
        }
      : IDENTITY_ROTATION;
    const swingQ: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(target, AutoMovieGeometryQuaternion.inverse(twistQ)),
    );
    const twistRad: number = 2 * AutoMovieGeometryMath.atan2(
      twistQ.x * axis.x + twistQ.y * axis.y + twistQ.z * axis.z,
      twistQ.w,
    );
    const swingVec: IAutoMovieVector3 = quatLog(swingQ);
    const s0: number = AutoMovieGeometryVector3.dot(swingVec, side) * DEG;
    const s1: number = AutoMovieGeometryVector3.dot(swingVec, cross) * DEG;
    const tDeg: number = twistRad * DEG;
    const c0 = rig.coordinates[meta.first]!;
    const c1 = rig.coordinates[meta.first + 1]!;
    const c2 = rig.coordinates[meta.first + 2]!;
    if (!coupledFollowers?.has(meta.first)) values[meta.first] = clamp(s0, c0.least, c0.most);
    if (!coupledFollowers?.has(meta.first + 1)) values[meta.first + 1] = clamp(s1, c1.least, c1.most);
    if (!coupledFollowers?.has(meta.first + 2)) values[meta.first + 2] = clamp(tDeg, c2.least, c2.most);
    return;
  }

  const turnIndices: number[] = [];
  const turnDirs: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < joint.motion.axes.length; ++i) {
    const ax = joint.motion.axes[i]!;
    const coordIndex: number = meta.first + i;
    if (ax.motion === "turn" && !coupledFollowers?.has(coordIndex)) {
      turnIndices.push(coordIndex);
      turnDirs.push(ax.direction);
    }
  }
  const n: number = turnIndices.length;
  if (n === 0) return;

  if (n === 1) {
    const d: IAutoMovieVector3 = turnDirs[0]!;
    const dotD: number = target.x * d.x + target.y * d.y + target.z * d.z;
    const deg: number = 2 * AutoMovieGeometryMath.atan2(dotD, target.w) * DEG;
    const c = rig.coordinates[turnIndices[0]!]!;
    values[turnIndices[0]!] = clamp(deg, c.least, c.most);
    return;
  }

  const qBuf = new Float64Array(4);
  const angles: number[] = turnIndices.map((idx: number): number => values[idx]! * RAD);
  const dirsWorld: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(n);
  for (let iter: number = 0; iter < 6; ++iter) {
    let cur: IAutoMovieQuaternion = IDENTITY_ROTATION;
    for (let i: number = 0; i < n; ++i) {
      dirsWorld[i] = rotateVec(cur, turnDirs[i]!);
      const d: IAutoMovieVector3 = turnDirs[i]!;
      const a: number = angles[i]!;
      AutoMovieGeometryRotationVectorOperations.turnOfVector(a * d.x, a * d.y, a * d.z, qBuf, 0);
      cur = AutoMovieGeometryQuaternion.multiply(cur, {
        x: qBuf[0]!,
        y: qBuf[1]!,
        z: qBuf[2]!,
        w: qBuf[3]!,
      });
    }
    const errQ: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      target,
      AutoMovieGeometryQuaternion.inverse(cur),
    );
    const errVec: IAutoMovieVector3 = quatLog(errQ);
    if (AutoMovieGeometryVector3.length(errVec) < 1e-10) break;

    const step: number[] = solveSmallNormal(dirsWorld, errVec, 1e-6);
    let maxStep: number = 0;
    for (let i: number = 0; i < n; ++i) {
      const c = rig.coordinates[turnIndices[i]!]!;
      const nextDeg: number = clamp((angles[i]! + step[i]!) * DEG, c.least, c.most);
      const diff: number = Math.abs(nextDeg * RAD - angles[i]!);
      if (diff > maxStep) maxStep = diff;
      angles[i] = nextDeg * RAD;
    }
    if (maxStep < 1e-9) break;
  }
  for (let i: number = 0; i < n; ++i) {
    const c = rig.coordinates[turnIndices[i]!]!;
    values[turnIndices[i]!] = clamp(angles[i]! * DEG, c.least, c.most);
  }
}

function solveSmallNormal(
  cols: readonly IAutoMovieVector3[],
  rhs: IAutoMovieVector3,
  damping: number,
): number[] {
  const n: number = cols.length;
  const a: number[] = new Array<number>(n * n).fill(0);
  const b: number[] = new Array<number>(n).fill(0);
  for (let i: number = 0; i < n; ++i) {
    b[i] = AutoMovieGeometryVector3.dot(cols[i]!, rhs);
    for (let j: number = 0; j < n; ++j)
      a[i * n + j] = AutoMovieGeometryVector3.dot(cols[i]!, cols[j]!) + (i === j ? damping : 0);
  }
  for (let k: number = 0; k < n; ++k) {
    let pivot: number = k;
    let best: number = Math.abs(a[k * n + k]!);
    for (let r: number = k + 1; r < n; ++r) {
      const v: number = Math.abs(a[r * n + k]!);
      if (v > best) {
        best = v;
        pivot = r;
      }
    }
    if (pivot !== k) {
      for (let c: number = k; c < n; ++c) {
        const tmp: number = a[k * n + c]!;
        a[k * n + c] = a[pivot * n + c]!;
        a[pivot * n + c] = tmp;
      }
      const tb: number = b[k]!;
      b[k] = b[pivot]!;
      b[pivot] = tb;
    }
    const diag: number = a[k * n + k]!;
    if (Math.abs(diag) < 1e-12) continue;
    for (let r: number = k + 1; r < n; ++r) {
      const factor: number = a[r * n + k]! / diag;
      for (let c: number = k; c < n; ++c) a[r * n + c] = a[r * n + c]! - factor * a[k * n + c]!;
      b[r] = b[r]! - factor * b[k]!;
    }
  }
  const x: number[] = new Array<number>(n).fill(0);
  for (let k: number = n - 1; k >= 0; --k) {
    let sum: number = b[k]!;
    for (let c: number = k + 1; c < n; ++c) sum -= a[k * n + c]! * x[c]!;
    const diag: number = a[k * n + k]!;
    x[k] = Math.abs(diag) > 1e-12 ? sum / diag : 0;
  }
  return x;
}

function quatLog(q: IAutoMovieQuaternion): IAutoMovieVector3 {
  const sign: number = q.w < 0 ? -1 : 1;
  const qx: number = sign * q.x;
  const qy: number = sign * q.y;
  const qz: number = sign * q.z;
  const qw: number = sign * q.w;
  const vLen: number = Math.sqrt(qx * qx + qy * qy + qz * qz);
  if (vLen < 1e-12) return { x: 2 * qx, y: 2 * qy, z: 2 * qz };
  const angle: number = 2 * AutoMovieGeometryMath.atan2(vLen, qw);
  const scale: number = angle / vLen;
  return { x: qx * scale, y: qy * scale, z: qz * scale };
}

function shortestArcQuaternion(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const dot: number = AutoMovieGeometryVector3.dot(from, to);
  if (dot < -0.999999) {
    const fallback: IAutoMovieVector3 = Math.abs(from.x) < 0.9
      ? { x: 1, y: 0, z: 0 }
      : { x: 0, y: 1, z: 0 };
    const dotF: number = AutoMovieGeometryVector3.dot(fallback, from);
    const ortho: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({
      x: fallback.x - dotF * from.x,
      y: fallback.y - dotF * from.y,
      z: fallback.z - dotF * from.z,
    });
    return { x: ortho.x, y: ortho.y, z: ortho.z, w: 0 };
  }
  const c: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(from, to);
  return AutoMovieGeometryQuaternion.normalize({ x: c.x, y: c.y, z: c.z, w: 1 + dot });
}

function rotateVec(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + q.y * tz - q.z * ty,
    y: v.y + q.w * ty + q.z * tx - q.x * tz,
    z: v.z + q.w * tz + q.x * ty - q.y * tx,
  };
}

function clamp(value: number, least: number, most: number): number {
  return value < least ? least : value > most ? most : value;
}
