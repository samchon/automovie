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

import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import { sweepFrames } from "../tree-sweep/sweepFrames";

const RAD: number = Math.PI / 180;
const DEG: number = 180 / Math.PI;
const IDENTITY_ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const ZERO_VEC: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function composeTf(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const aq: IAutoMovieQuaternion = a.rotation;
  const bq: IAutoMovieQuaternion = b.rotation;
  const bp: IAutoMovieVector3 = b.position;
  const tx: number = 2 * (aq.y * bp.z - aq.z * bp.y);
  const ty: number = 2 * (aq.z * bp.x - aq.x * bp.z);
  const tz: number = 2 * (aq.x * bp.y - aq.y * bp.x);
  return {
    position: {
      x: a.position.x + bp.x + aq.w * tx + aq.y * tz - aq.z * ty,
      y: a.position.y + bp.y + aq.w * ty + aq.z * tx - aq.x * tz,
      z: a.position.z + bp.z + aq.w * tz + aq.x * ty - aq.y * tx,
    },
    rotation: {
      x: aq.w * bq.x + aq.x * bq.w + aq.y * bq.z - aq.z * bq.y,
      y: aq.w * bq.y - aq.x * bq.z + aq.y * bq.w + aq.z * bq.x,
      z: aq.w * bq.z + aq.x * bq.y - aq.y * bq.x + aq.z * bq.w,
      w: aq.w * bq.w - aq.x * bq.x - aq.y * bq.y - aq.z * bq.z,
    },
  };
}

/** Advance a rigid transform across one link joint using current coordinate values. */
function stepLinkFrame(
  rig: IAutoMovieResolvedRig,
  parentFrame: IAutoMovieRigidTransform,
  link: number,
  values: Float64Array,
  qScratch: Float64Array,
): IAutoMovieRigidTransform {
  const { joint, first } = rig.links[link]!;
  const { frame, motion }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
  const pfx: number = parentFrame.position.x;
  const pfy: number = parentFrame.position.y;
  const pfz: number = parentFrame.position.z;
  const pqx: number = parentFrame.rotation.x;
  const pqy: number = parentFrame.rotation.y;
  const pqz: number = parentFrame.rotation.z;
  const pqw: number = parentFrame.rotation.w;
  const fpx: number = frame.position.x;
  const fpy: number = frame.position.y;
  const fpz: number = frame.position.z;
  let px: number;
  let py: number;
  let pz: number;
  if (fpx === 0 && fpy === 0 && fpz === 0) {
    px = pfx;
    py = pfy;
    pz = pfz;
  } else {
    const tx: number = 2 * (pqy * fpz - pqz * fpy);
    const ty: number = 2 * (pqz * fpx - pqx * fpz);
    const tz: number = 2 * (pqx * fpy - pqy * fpx);
    px = pfx + (fpx + pqw * tx + pqy * tz - pqz * ty);
    py = pfy + (fpy + pqw * ty + pqz * tx - pqx * tz);
    pz = pfz + (fpz + pqw * tz + pqx * ty - pqy * tx);
  }
  const frx: number = frame.rotation.x;
  const fry: number = frame.rotation.y;
  const frz: number = frame.rotation.z;
  const frw: number = frame.rotation.w;
  let qx: number;
  let qy: number;
  let qz: number;
  let qw: number;
  if (frx === 0 && fry === 0 && frz === 0 && frw === 1) {
    qx = pqx;
    qy = pqy;
    qz = pqz;
    qw = pqw;
  } else {
    qx = pqw * frx + frw * pqx + pqy * frz - pqz * fry;
    qy = pqw * fry + frw * pqy + pqz * frx - pqx * frz;
    qz = pqw * frz + frw * pqz + pqx * fry - pqy * frx;
    qw = pqw * frw - pqx * frx - pqy * fry - pqz * frz;
  }
  if (motion.type === "axes") {
    const axes = motion.axes;
    for (let i: number = 0; i < axes.length; ++i) {
      const { motion: kind, direction } = axes[i]!;
      const value: number = values[first + i]!;
      if (value === 0) continue;
      const dx: number = direction.x;
      const dy: number = direction.y;
      const dz: number = direction.z;
      if (kind === "slide") {
        const tx: number = 2 * (qy * dz - qz * dy);
        const ty: number = 2 * (qz * dx - qx * dz);
        const tz: number = 2 * (qx * dy - qy * dx);
        px += value * (dx + qw * tx + qy * tz - qz * ty);
        py += value * (dy + qw * ty + qz * tx - qx * tz);
        pz += value * (dz + qw * tz + qx * ty - qy * tx);
      } else {
        const angle: number = RAD * value;
        AutoMovieGeometryRotationVectorOperations.turnOfVector(
          angle * dx,
          angle * dy,
          angle * dz,
          qScratch,
          0,
        );
        const bx: number = qScratch[0]!;
        const by: number = qScratch[1]!;
        const bz: number = qScratch[2]!;
        const bw: number = qScratch[3]!;
        const nx: number = qw * bx + bw * qx + qy * bz - qz * by;
        const ny: number = qw * by + bw * qy + qz * bx - qx * bz;
        const nz: number = qw * bz + bw * qz + qx * by - qy * bx;
        const nw: number = qw * bw - qx * bx - qy * by - qz * bz;
        qx = nx;
        qy = ny;
        qz = nz;
        qw = nw;
      }
    }
  } else {
    const { axis, side } = motion;
    const ax: number = axis.x;
    const ay: number = axis.y;
    const az: number = axis.z;
    const sx: number = side.x;
    const sy: number = side.y;
    const sz: number = side.z;
    const crx: number = ay * sz - az * sy;
    const cry: number = az * sx - ax * sz;
    const crz: number = ax * sy - ay * sx;
    const bxVal: number = RAD * values[first]!;
    const byVal: number = RAD * values[first + 1]!;
    const twist: number = RAD * values[first + 2]!;
    const swx: number = bxVal * sx + byVal * crx;
    const swy: number = bxVal * sy + byVal * cry;
    const swz: number = bxVal * sz + byVal * crz;
    if (swx !== 0 || swy !== 0 || swz !== 0) {
      AutoMovieGeometryRotationVectorOperations.turnOfVector(swx, swy, swz, qScratch, 0);
      const bx: number = qScratch[0]!;
      const by: number = qScratch[1]!;
      const bz: number = qScratch[2]!;
      const bw: number = qScratch[3]!;
      const nx: number = qw * bx + bw * qx + qy * bz - qz * by;
      const ny: number = qw * by + bw * qy + qz * bx - qx * bz;
      const nz: number = qw * bz + bw * qz + qx * by - qy * bx;
      const nw: number = qw * bw - qx * bx - qy * by - qz * bz;
      qx = nx;
      qy = ny;
      qz = nz;
      qw = nw;
    }
    if (twist !== 0) {
      AutoMovieGeometryRotationVectorOperations.turnOfVector(
        twist * ax,
        twist * ay,
        twist * az,
        qScratch,
        0,
      );
      const bx: number = qScratch[0]!;
      const by: number = qScratch[1]!;
      const bz: number = qScratch[2]!;
      const bw: number = qScratch[3]!;
      const nx: number = qw * bx + bw * qx + qy * bz - qz * by;
      const ny: number = qw * by + bw * qy + qz * bx - qx * bz;
      const nz: number = qw * bz + bw * qz + qx * by - qy * bx;
      const nw: number = qw * bw - qx * bx - qy * by - qz * bz;
      qx = nx;
      qy = ny;
      qz = nz;
      qw = nw;
    }
  }
  return {
    position: { x: px, y: py, z: pz },
    rotation: { x: qx, y: qy, z: qz, w: qw },
  };
}

/** Advance a rigid transform along a root-ordered chain slice `[startIndex, endIndex)`. */
function walkChainLinks(
  rig: IAutoMovieResolvedRig,
  startFrame: IAutoMovieRigidTransform,
  values: Float64Array,
  chain: readonly number[],
  startIndex: number,
  endIndex: number,
  qScratch: Float64Array,
): IAutoMovieRigidTransform {
  let cur: IAutoMovieRigidTransform = startFrame;
  for (let i: number = startIndex; i < endIndex; ++i)
    cur = stepLinkFrame(rig, cur, chain[i]!, values, qScratch);
  return cur;
}

/**
 * Closed-form analytic two-bone IK solver for an articulated rig chain.
 *
 * Converts a distal site target into the end-joint target via `W_end = W_target * S^-1`,
 * solves the bend triangle in the pole plane using the law of cosines with soft-reach
 * clamping, maps the target orientations onto arbitrary `"axes"` or `"ball"` rig joints
 * within declared rig limits, and verifies the resulting site transform by forward kinematics.
 *
 * @reference [Unreal Engine 5.8](https://github.com/EpicGames/UnrealEngine/blob/5.8/Engine/Source/Runtime/AnimGraphRuntime/Private/BoneControllers/AnimNode_TwoBoneIK.cpp): closed-form law-of-cosines limb IK.
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation/blob/master/src/animation/runtime/ik_two_bone_job.cc): analytic two-bone IK and soft-extension reach clamping.
 */
export function solveTwoBoneIK(
  rig: IAutoMovieResolvedRig,
  root: IAutoMovieRigidTransform,
  values: Float64Array,
  chain: solveTwoBoneIK.IResolvedChain,
  target: solveTwoBoneIK.ITarget,
): solveTwoBoneIK.IResult {
  const { upperLink, bendLink, endLink, poleBody, e1, e2, e3, vUnit, upperLength, lowerLength } = chain;
  const qScratch: Float64Array = target.qScratch ?? new Float64Array(4);
  const totalReach: number = upperLength + lowerLength;
  const siteTransform: IAutoMovieRigidTransform = chain.sites.get(target.site) ?? {
    position: ZERO_VEC,
    rotation: IDENTITY_ROTATION,
  };

  // Sweep ancestor chain from root to upperLink's parent directly without full-rig allocation.
  const parentFrame: IAutoMovieRigidTransform = walkChainLinks(
    rig,
    root,
    values,
    chain.full,
    1,
    chain.ancestors.length,
    qScratch,
  );
  const upperMount: IAutoMovieRigidTransform = composeTf(
    parentFrame,
    rig.rig.joints![rig.links[upperLink]!.joint]!.frame,
  );
  const p0: IAutoMovieVector3 = upperMount.position;

  // Determine target end-joint (ankle/wrist) position from distal site target.
  const desiredEndRot: IAutoMovieQuaternion | null = target.rotation === undefined
    ? null
    : AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          target.rotation,
          AutoMovieGeometryQuaternion.inverse(siteTransform.rotation),
        ),
      );
  const endPos: IAutoMovieVector3 = desiredEndRot !== null
    ? AutoMovieGeometryVector3.subtract(
        target.position,
        rotateVec(desiredEndRot, siteTransform.position),
      )
    : AutoMovieGeometryVector3.subtract(
        target.position,
        rotateVec(root.rotation, siteTransform.position),
      );

  // Law of cosines in the pole plane with soft reach clamping.
  const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(endPos, p0);
  const rawDist: number = AutoMovieGeometryVector3.length(delta);
  const minDist: number = Math.abs(upperLength - lowerLength) + 1e-5;
  const maxDist: number = totalReach * (1 - 1e-4);
  const clampedDist: number = rawDist < minDist
    ? minDist
    : rawDist > maxDist
      ? maxDist
      : rawDist;
  const eHat: IAutoMovieVector3 = rawDist > 1e-9
    ? AutoMovieGeometryVector3.scale(delta, 1 / rawDist)
    : { x: 0, y: -1, z: 0 };

  const poleWorld: IAutoMovieVector3 = rotateVec(root.rotation, poleBody);
  const nHat: IAutoMovieVector3 = projectUnitPerp(poleWorld, eHat);
  const x: number = (upperLength * upperLength + clampedDist * clampedDist - lowerLength * lowerLength) /
    (2 * clampedDist);
  const hSq: number = upperLength * upperLength - x * x;
  const h: number = hSq > 0 ? Math.sqrt(hSq) : 0;

  // Desired world unit direction of upper bone (p0 -> pMid).
  const uWorld: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize({
    x: x * eHat.x + h * nHat.x,
    y: x * eHat.y + h * nHat.y,
    z: x * eHat.z + h * nHat.z,
  });

  // Construct target world orientation for upperLink aligning uLocal -> uWorld and poleLocal -> nHat.
  const f1: IAutoMovieVector3 = uWorld;
  const f2: IAutoMovieVector3 = projectUnitPerp(nHat, f1);
  const f3: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(f1, f2);
  const desiredUpperWorld: IAutoMovieQuaternion = basisToQuaternion(f1, f2, f3, e1, e2, e3);
  const upperRel: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
    AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.inverse(upperMount.rotation),
      desiredUpperWorld,
    ),
  );
  writeJointRotation(rig, upperLink, upperRel, values, chain.coupledFollowers, qScratch);

  // Advance incrementally from parentFrame through upperLink to bendLink's parent.
  const bendParentFrame: IAutoMovieRigidTransform = walkChainLinks(
    rig,
    parentFrame,
    values,
    chain.full,
    chain.ancestors.length,
    chain.toBend.length,
    qScratch,
  );
  const bendMount: IAutoMovieRigidTransform = composeTf(
    bendParentFrame,
    rig.rig.joints![rig.links[bendLink]!.joint]!.frame,
  );
  const pMidActual: IAutoMovieVector3 = bendMount.position;
  const targetLowerWorld: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(endPos, pMidActual);
  const targetLowerLen: number = AutoMovieGeometryVector3.length(targetLowerWorld);
  const vLocalLen: number = lowerLength;
  if (targetLowerLen > 1e-9 && vLocalLen > 1e-9) {
    const targetLowerMount: IAutoMovieVector3 = rotateVec(
      AutoMovieGeometryQuaternion.inverse(bendMount.rotation),
      AutoMovieGeometryVector3.scale(targetLowerWorld, 1 / targetLowerLen),
    );
    solveBendJoint(rig, bendLink, vUnit, targetLowerMount, values, chain.coupledFollowers, qScratch);
  }

  // Solve end joint orientation if a site rotation is requested.
  let endParentFrame: IAutoMovieRigidTransform | null = null;
  if (desiredEndRot !== null) {
    endParentFrame = walkChainLinks(
      rig,
      bendParentFrame,
      values,
      chain.full,
      chain.toBend.length,
      chain.toEnd.length,
      qScratch,
    );
    const endMount: IAutoMovieRigidTransform = composeTf(
      endParentFrame,
      rig.rig.joints![rig.links[endLink]!.joint]!.frame,
    );
    const endRel: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.inverse(endMount.rotation),
        desiredEndRot,
      ),
    );
    writeJointRotation(rig, endLink, endRel, values, chain.coupledFollowers, qScratch);
  }

  // Verify achieved site position via direct forward kinematics (optional for internal callers).
  if (target.skipVerify === true) {
    return {
      achieved: {
        position: target.position,
        rotation: target.rotation ?? IDENTITY_ROTATION,
      },
      positionError: 0,
      saturated: rawDist > maxDist || rawDist < minDist,
    };
  }
  const endFrame: IAutoMovieRigidTransform = endParentFrame !== null
    ? walkChainLinks(rig, endParentFrame, values, chain.full, chain.toEnd.length, chain.full.length, qScratch)
    : walkChainLinks(rig, bendParentFrame, values, chain.full, chain.toBend.length, chain.full.length, qScratch);
  const achievedSite: IAutoMovieRigidTransform = composeTf(
    endFrame,
    siteTransform,
  );
  const positionError: number = AutoMovieGeometryVector3.distance(
    achievedSite.position,
    target.position,
  );
  return {
    achieved: achievedSite,
    positionError,
    saturated: rawDist > maxDist || rawDist < minDist,
  };
}

export namespace solveTwoBoneIK {
  /** Pre-resolved link indices, local bone vectors, and site transforms for one chain. */
  export interface IResolvedChain {
    readonly upper: string;
    readonly upperLink: number;
    readonly bendLink: number;
    readonly endLink: number;
    readonly poleBody: IAutoMovieVector3;
    readonly uLocal: IAutoMovieVector3;
    readonly vLocal: IAutoMovieVector3;
    readonly upperLength: number;
    readonly lowerLength: number;
    readonly poleLocal: IAutoMovieVector3;
    readonly e1: IAutoMovieVector3;
    readonly e2: IAutoMovieVector3;
    readonly e3: IAutoMovieVector3;
    readonly vUnit: IAutoMovieVector3;
    readonly ancestors: readonly number[];
    readonly toBend: readonly number[];
    readonly toEnd: readonly number[];
    readonly full: readonly number[];
    /** Rigid transform from `endLink` to each declared site id on the chain. */
    readonly sites: ReadonlyMap<string, IAutoMovieRigidTransform>;
    /** Coupled follower coordinates on this rig that IK must leave to `followCouplings`. */
    readonly coupledFollowers: ReadonlySet<number>;
  }

  /** Desired distal site pose in world coordinates. */
  export interface ITarget {
    readonly site: string;
    readonly position: IAutoMovieVector3;
    readonly rotation?: IAutoMovieQuaternion;
    /** When true, skip the trailing FK verification sweep (for internal curve fitting). */
    readonly skipVerify?: boolean;
    /** Optional caller-owned 4-element scratch buffer reused across calls within one request. */
    readonly qScratch?: Float64Array;
  }

  /** Optional request-local rig tables shared across sibling chain resolutions in one call. */
  export interface IResolveContext {
    readonly linkIndex?: ReadonlyMap<string, number>;
    readonly coupledFollowers?: ReadonlySet<number>;
    readonly restValues?: Float64Array;
    readonly restFrames?: Float64Array;
    readonly qScratch?: Float64Array;
  }

  /** Forward-kinematic verification of the analytic solve. */
  export interface IResult {
    readonly achieved: IAutoMovieRigidTransform;
    readonly positionError: number;
    readonly saturated: boolean;
  }

  /**
   * Resolve link indices, rest bone vectors, bend-plane orientation, and site offsets
   * once per chain for an admitted rig. Returns `null` if any named link is missing.
   */
  export function resolveChain(
    rig: IAutoMovieResolvedRig,
    spec: {
      readonly upper: string;
      readonly bend: string;
      readonly end: string;
      readonly pole: IAutoMovieVector3;
      readonly sites: readonly string[];
    },
    context?: IResolveContext,
  ): IResolvedChain | null {
    let linkIndex: ReadonlyMap<string, number>;
    if (context?.linkIndex !== undefined) {
      linkIndex = context.linkIndex;
    } else {
      const built = new Map<string, number>();
      for (let i: number = 0; i < rig.links.length; ++i) built.set(rig.links[i]!.id, i);
      linkIndex = built;
    }
    const upperLink: number | undefined = linkIndex.get(spec.upper);
    const bendLink: number | undefined = linkIndex.get(spec.bend);
    const endLink: number | undefined = linkIndex.get(spec.end);
    if (upperLink === undefined || bendLink === undefined || endLink === undefined)
      return null;

    const restValues: Float64Array = context?.restValues ?? Float64Array.from(rig.coordinates, ({ rest }) => rest);
    const restFrames: Float64Array = context?.restFrames ?? sweepFrames(
      rig,
      {
        body: 0,
        root: { position: ZERO_VEC, rotation: IDENTITY_ROTATION },
        values: restValues,
        velocity: null,
        rates: null,
      },
      null,
      false,
      false,
    ).frames;
    const upperFrame: IAutoMovieRigidTransform = readLinkFrame(restFrames, upperLink);
    const bendFrame: IAutoMovieRigidTransform = readLinkFrame(restFrames, bendLink);
    const endFrame: IAutoMovieRigidTransform = readLinkFrame(restFrames, endLink);
    const invUpper: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(upperFrame);
    const invBend: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(bendFrame);
    const invEnd: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(endFrame);

    const uRel: IAutoMovieRigidTransform = composeTf(invUpper, bendFrame);
    const vRel: IAutoMovieRigidTransform = composeTf(invBend, endFrame);
    const uLocal: IAutoMovieVector3 = uRel.position;
    const vLocal: IAutoMovieVector3 = vRel.position;
    const upperLength: number = AutoMovieGeometryVector3.length(uLocal);
    const lowerLength: number = AutoMovieGeometryVector3.length(vLocal);
    if (upperLength <= 1e-8 || lowerLength <= 1e-8) return null;

    const full: readonly number[] = pathFromRoot(rig, endLink);
    const upperIdx: number = full.indexOf(upperLink);
    const bendIdx: number = full.indexOf(bendLink);
    const ancestors: readonly number[] = upperIdx >= 0
      ? full.slice(0, upperIdx)
      : pathFromRoot(rig, rig.links[upperLink]!.parent);
    const toBend: readonly number[] = bendIdx >= 0
      ? full.slice(0, bendIdx)
      : pathFromRoot(rig, rig.links[bendLink]!.parent);
    const toEnd: readonly number[] = full.slice(0, full.length - 1);

    // Probe the bend joint's admitted sign to infer the natural bend-plane pole in upperLink frame.
    const poleLocal: IAutoMovieVector3 = probePoleLocal(
      rig,
      upperLink,
      bendLink,
      full,
      upperIdx,
      restValues,
      uLocal,
      spec.pole,
      context?.qScratch ?? new Float64Array(4),
    );

    // Map every declared site id to its transform relative to endLink.
    const sites = new Map<string, IAutoMovieRigidTransform>();
    const wanted = new Set<string>(spec.sites);
    const declaredSites = rig.rig.sites ?? [];
    for (let i: number = 0; i < rig.sites.length; ++i) {
      const site = rig.sites[i]!;
      if (!wanted.has(site.id) || site.link < 0) continue;
      const declared = declaredSites[i];
      if (declared === undefined || declared.on.type !== "link") continue;
      const hostFrame: IAutoMovieRigidTransform = readLinkFrame(restFrames, site.link);
      const worldSite: IAutoMovieRigidTransform = composeTf(
        hostFrame,
        declared.on.frame,
      );
      sites.set(site.id, composeTf(invEnd, worldSite));
    }

    const coupledFollowers: ReadonlySet<number> = context?.coupledFollowers ?? new Set(
      listLedCoordinates(rig).map(({ follower }) => follower),
    );

    const e1: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(uLocal, 1 / upperLength);
    const e2: IAutoMovieVector3 = projectUnitPerp(poleLocal, e1);
    const e3: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(e1, e2);
    const vUnit: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(vLocal, 1 / lowerLength);

    return {
      upper: spec.upper,
      upperLink,
      bendLink,
      endLink,
      poleBody: AutoMovieGeometryVector3.normalize(spec.pole),
      uLocal,
      vLocal,
      upperLength,
      lowerLength,
      poleLocal,
      e1,
      e2,
      e3,
      vUnit,
      ancestors,
      toBend,
      toEnd,
      full,
      sites,
      coupledFollowers,
    };
  }

  /**
   * Evaluate the world rigid transform of the terminal link in a root-ordered chain
   * without allocating a full-rig frame buffer.
   */
  export function evalChainEndFrame(
    rig: IAutoMovieResolvedRig,
    root: IAutoMovieRigidTransform,
    values: Float64Array,
    full: readonly number[],
    qScratch?: Float64Array,
  ): IAutoMovieRigidTransform {
    return walkChainLinks(rig, root, values, full, 1, full.length, qScratch ?? new Float64Array(4));
  }
}

function pathFromRoot(rig: IAutoMovieResolvedRig, leaf: number): readonly number[] {
  const rev: number[] = [];
  for (let cur: number = leaf; cur >= 0; cur = rig.links[cur]!.parent) rev.push(cur);
  rev.reverse();
  return rev;
}

function readLinkFrame(frames: Float64Array, link: number): IAutoMovieRigidTransform {
  const o: number = 7 * link;
  return {
    position: { x: frames[o]!, y: frames[o + 1]!, z: frames[o + 2]! },
    rotation: { x: frames[o + 3]!, y: frames[o + 4]!, z: frames[o + 5]!, w: frames[o + 6]! },
  };
}

function probePoleLocal(
  rig: IAutoMovieResolvedRig,
  upperLink: number,
  bendLink: number,
  full: readonly number[],
  upperIdx: number,
  restValues: Float64Array,
  uLocal: IAutoMovieVector3,
  poleBody: IAutoMovieVector3,
  qScratch: Float64Array,
): IAutoMovieVector3 {
  const bendMeta = rig.links[bendLink]!;
  if (bendMeta.count > 0) {
    const coordIndex: number = bendMeta.first;
    const coord = rig.coordinates[coordIndex]!;
    const posTest: number = Math.min(coord.most, Math.max(coord.least, 35));
    const negTest: number = Math.min(coord.most, Math.max(coord.least, -35));
    const testVal: number = Math.abs(posTest - coord.rest) >= Math.abs(negTest - coord.rest)
      ? posTest
      : negTest;
    if (Math.abs(testVal - coord.rest) > 1e-3) {
      const testValues: Float64Array = restValues.slice();
      testValues[coordIndex] = testVal;
      const rootTf: IAutoMovieRigidTransform = { position: ZERO_VEC, rotation: IDENTITY_ROTATION };
      let upperTf: IAutoMovieRigidTransform;
      let endTf: IAutoMovieRigidTransform;
      if (upperIdx >= 0) {
        upperTf = walkChainLinks(rig, rootTf, testValues, full, 1, upperIdx + 1, qScratch);
        endTf = walkChainLinks(rig, upperTf, testValues, full, upperIdx + 1, full.length, qScratch);
      } else {
        const upperPath: readonly number[] = pathFromRoot(rig, upperLink);
        upperTf = walkChainLinks(rig, rootTf, testValues, upperPath, 1, upperPath.length, qScratch);
        endTf = walkChainLinks(rig, rootTf, testValues, full, 1, full.length, qScratch);
      }
      const invUpper: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.inverse(upperTf);
      const endInUpper: IAutoMovieVector3 = composeTf(invUpper, endTf).position;
      const chordSq: number = AutoMovieGeometryVector3.dot(endInUpper, endInUpper);
      if (chordSq > 1e-9) {
        const proj: number = AutoMovieGeometryVector3.dot(uLocal, endInUpper) / chordSq;
        const jut: IAutoMovieVector3 = {
          x: uLocal.x - proj * endInUpper.x,
          y: uLocal.y - proj * endInUpper.y,
          z: uLocal.z - proj * endInUpper.z,
        };
        const len: number = AutoMovieGeometryVector3.length(jut);
        if (len > 1e-6) return AutoMovieGeometryVector3.scale(jut, 1 / len);
      }
    }
  }
  return AutoMovieGeometryVector3.normalize(poleBody);
}

function solveBendJoint(
  rig: IAutoMovieResolvedRig,
  bendLink: number,
  vUnit: IAutoMovieVector3,
  targetUnit: IAutoMovieVector3,
  values: Float64Array,
  coupledFollowers: ReadonlySet<number>,
  qScratch: Float64Array,
): void {
  const meta = rig.links[bendLink]!;
  if (meta.count === 0) return;
  const joint: IAutoMovieRigJoint = rig.rig.joints![meta.joint]!;
  if (joint.motion.type === "axes") {
    const freeTurnAxes: { readonly coordIndex: number; readonly direction: IAutoMovieVector3 }[] = [];
    for (let i: number = 0; i < joint.motion.axes.length; ++i) {
      const axis = joint.motion.axes[i]!;
      const coordIndex: number = meta.first + i;
      if (axis.motion === "turn" && !coupledFollowers.has(coordIndex))
        freeTurnAxes.push({ coordIndex, direction: axis.direction });
    }
    if (freeTurnAxes.length === 1) {
      const { coordIndex, direction: d } = freeTurnAxes[0]!;
      const u1: IAutoMovieVector3 = projectPerp(vUnit, d);
      const u2: IAutoMovieVector3 = projectPerp(targetUnit, d);
      const l1: number = AutoMovieGeometryVector3.length(u1);
      const l2: number = AutoMovieGeometryVector3.length(u2);
      if (l1 <= 1e-9 || l2 <= 1e-9) return;
      const cross: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(u1, u2);
      const sinA: number = AutoMovieGeometryVector3.dot(cross, d);
      const cosA: number = AutoMovieGeometryVector3.dot(u1, u2);
      const angleDeg: number = AutoMovieGeometryMath.atan2(sinA, cosA) * DEG;
      const coord = rig.coordinates[coordIndex]!;
      values[coordIndex] = clamp(angleDeg, coord.least, coord.most);
      return;
    }
  }
  const q: IAutoMovieQuaternion = shortestArcQuaternion(vUnit, targetUnit);
  writeJointRotation(rig, bendLink, q, values, coupledFollowers, qScratch);
}

/**
 * Project a desired relative joint rotation `target` onto the link's rig joint coordinates
 * (supporting both `"ball"` swing-twist and 1/2/3-axis `"axes"` joints) within rig limits.
 */
function writeJointRotation(
  rig: IAutoMovieResolvedRig,
  link: number,
  rawTarget: IAutoMovieQuaternion,
  values: Float64Array,
  coupledFollowers: ReadonlySet<number>,
  qBuf: Float64Array,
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
    if (!coupledFollowers.has(meta.first)) values[meta.first] = clamp(s0, c0.least, c0.most);
    if (!coupledFollowers.has(meta.first + 1)) values[meta.first + 1] = clamp(s1, c1.least, c1.most);
    if (!coupledFollowers.has(meta.first + 2)) values[meta.first + 2] = clamp(tDeg, c2.least, c2.most);
    return;
  }

  // "axes" joint: collect non-follower rotational axes and fit target quaternion with exact 1-axis
  // or fast damped Gauss-Newton on SO(3) (converges to < 1e-10 rad in <= 4 iterations).
  const turnIndices: number[] = [];
  const turnDirs: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < joint.motion.axes.length; ++i) {
    const ax = joint.motion.axes[i]!;
    const coordIndex: number = meta.first + i;
    if (ax.motion === "turn" && !coupledFollowers.has(coordIndex)) {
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

  // Initialize from exact closed-form Euler angles for orthogonal 2/3-axis joints
  // (exact to machine precision when unclamped, skipping Gauss-Newton completely).
  const closed: number[] | null = initialOrthogonalAngles(target, turnDirs);
  if (closed !== null) {
    let allInside: boolean = true;
    for (let i: number = 0; i < n; ++i) {
      const deg: number = closed[i]! * DEG;
      const c = rig.coordinates[turnIndices[i]!]!;
      if (deg < c.least || deg > c.most) {
        allInside = false;
        break;
      }
    }
    if (allInside) {
      for (let i: number = 0; i < n; ++i) values[turnIndices[i]!] = closed[i]! * DEG;
      return;
    }
  }
  const angles: number[] = closed !== null
    ? closed.map((rad, i) => {
        const c = rig.coordinates[turnIndices[i]!]!;
        return clamp(rad * DEG, c.least, c.most) * RAD;
      })
    : turnIndices.map((idx) => values[idx]! * RAD);
  const dirsWorld: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(n);
  for (let iter: number = 0; iter < 6; ++iter) {
    let cur: IAutoMovieQuaternion = IDENTITY_ROTATION;
    for (let i: number = 0; i < n; ++i) {
      dirsWorld[i] = rotateVec(cur, turnDirs[i]!);
      const d = turnDirs[i]!;
      const a = angles[i]!;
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
    const errNorm: number = AutoMovieGeometryVector3.length(errVec);
    if (errNorm < 1e-10) break;

    // Solve (J^T J + lambda I) dx = J^T errVec for n <= 3.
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

/**
 * Exact closed-form intrinsic Euler angles `[a0, a1]` or `[a0, a1, a2]` (radians) for
 * mutually orthogonal unit turn axes, or `null` when the axes are non-orthogonal or `n > 3`.
 */
function initialOrthogonalAngles(
  target: IAutoMovieQuaternion,
  dirs: readonly IAutoMovieVector3[],
): number[] | null {
  const n: number = dirs.length;
  if (n !== 2 && n !== 3) return null;
  const d0: IAutoMovieVector3 = dirs[0]!;
  const d1: IAutoMovieVector3 = dirs[1]!;
  if (
    Math.abs(AutoMovieGeometryVector3.dot(d0, d0) - 1) > 1e-5 ||
    Math.abs(AutoMovieGeometryVector3.dot(d1, d1) - 1) > 1e-5 ||
    Math.abs(AutoMovieGeometryVector3.dot(d0, d1)) > 1e-6
  )
    return null;
  const cross01: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(d0, d1);
  if (n === 2) {
    const d2: IAutoMovieVector3 = cross01;
    const u: IAutoMovieVector3 = rotateVec(target, d2);
    const u0: number = AutoMovieGeometryVector3.dot(u, d0);
    const u1: number = AutoMovieGeometryVector3.dot(u, d1);
    const u2: number = AutoMovieGeometryVector3.dot(u, d2);
    const cos1: number = Math.sqrt(u1 * u1 + u2 * u2);
    const a1: number = AutoMovieGeometryMath.atan2(u0, cos1);
    let a0: number;
    if (cos1 > 1e-6) {
      a0 = AutoMovieGeometryMath.atan2(-u1, u2);
    } else {
      const w: IAutoMovieVector3 = rotateVec(target, d1);
      a0 = AutoMovieGeometryMath.atan2(
        AutoMovieGeometryVector3.dot(w, d2),
        AutoMovieGeometryVector3.dot(w, d1),
      );
    }
    return [a0, a1];
  }
  const d2: IAutoMovieVector3 = dirs[2]!;
  if (
    Math.abs(AutoMovieGeometryVector3.dot(d2, d2) - 1) > 1e-5 ||
    Math.abs(AutoMovieGeometryVector3.dot(d1, d2)) > 1e-6 ||
    Math.abs(AutoMovieGeometryVector3.dot(d0, d2)) > 1e-6
  )
    return null;
  const handed: number = AutoMovieGeometryVector3.dot(cross01, d2) >= 0 ? 1 : -1;
  const u: IAutoMovieVector3 = rotateVec(target, d2);
  const u0: number = AutoMovieGeometryVector3.dot(u, d0);
  const u1: number = AutoMovieGeometryVector3.dot(u, d1);
  const u2: number = AutoMovieGeometryVector3.dot(u, d2);
  const cos1: number = Math.sqrt(u1 * u1 + u2 * u2);
  const a1: number = AutoMovieGeometryMath.atan2(handed * u0, cos1);
  let a0: number;
  let a2: number;
  if (cos1 > 1e-6) {
    a0 = AutoMovieGeometryMath.atan2(-handed * u1, u2);
    const v: IAutoMovieVector3 = rotateVec(AutoMovieGeometryQuaternion.inverse(target), d0);
    a2 = AutoMovieGeometryMath.atan2(
      -handed * AutoMovieGeometryVector3.dot(v, d1),
      AutoMovieGeometryVector3.dot(v, d0),
    );
  } else {
    const w: IAutoMovieVector3 = rotateVec(target, d1);
    a0 = AutoMovieGeometryMath.atan2(
      handed * AutoMovieGeometryVector3.dot(w, d2),
      AutoMovieGeometryVector3.dot(w, d1),
    );
    a2 = 0;
  }
  return [a0, a1, a2];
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
  // Gaussian elimination with partial pivoting for n <= 3.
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
    const ortho: IAutoMovieVector3 = projectUnitPerp(
      Math.abs(from.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 },
      from,
    );
    return { x: ortho.x, y: ortho.y, z: ortho.z, w: 0 };
  }
  const c: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(from, to);
  return AutoMovieGeometryQuaternion.normalize({ x: c.x, y: c.y, z: c.z, w: 1 + dot });
}

function basisToQuaternion(
  f1: IAutoMovieVector3,
  f2: IAutoMovieVector3,
  f3: IAutoMovieVector3,
  e1: IAutoMovieVector3,
  e2: IAutoMovieVector3,
  e3: IAutoMovieVector3,
): IAutoMovieQuaternion {
  // R = [f1 f2 f3] * [e1 e2 e3]^T
  const m00: number = f1.x * e1.x + f2.x * e2.x + f3.x * e3.x;
  const m01: number = f1.x * e1.y + f2.x * e2.y + f3.x * e3.y;
  const m02: number = f1.x * e1.z + f2.x * e2.z + f3.x * e3.z;
  const m10: number = f1.y * e1.x + f2.y * e2.x + f3.y * e3.x;
  const m11: number = f1.y * e1.y + f2.y * e2.y + f3.y * e3.y;
  const m12: number = f1.y * e1.z + f2.y * e2.z + f3.y * e3.z;
  const m20: number = f1.z * e1.x + f2.z * e2.x + f3.z * e3.x;
  const m21: number = f1.z * e1.y + f2.z * e2.y + f3.z * e3.y;
  const m22: number = f1.z * e1.z + f2.z * e2.z + f3.z * e3.z;
  const trace: number = m00 + m11 + m22;
  if (trace > 0) {
    const s: number = 2 * Math.sqrt(trace + 1);
    return AutoMovieGeometryQuaternion.normalize({
      x: (m21 - m12) / s,
      y: (m02 - m20) / s,
      z: (m10 - m01) / s,
      w: 0.25 * s,
    });
  }
  if (m00 > m11 && m00 > m22) {
    const s: number = 2 * Math.sqrt(1 + m00 - m11 - m22);
    return AutoMovieGeometryQuaternion.normalize({
      x: 0.25 * s,
      y: (m01 + m10) / s,
      z: (m02 + m20) / s,
      w: (m21 - m12) / s,
    });
  }
  if (m11 > m22) {
    const s: number = 2 * Math.sqrt(1 + m11 - m00 - m22);
    return AutoMovieGeometryQuaternion.normalize({
      x: (m01 + m10) / s,
      y: 0.25 * s,
      z: (m12 + m21) / s,
      w: (m02 - m20) / s,
    });
  }
  const s: number = 2 * Math.sqrt(1 + m22 - m00 - m11);
  return AutoMovieGeometryQuaternion.normalize({
    x: (m02 + m20) / s,
    y: (m12 + m21) / s,
    z: 0.25 * s,
    w: (m10 - m01) / s,
  });
}

function projectPerp(v: IAutoMovieVector3, unitAxis: IAutoMovieVector3): IAutoMovieVector3 {
  const dot: number = AutoMovieGeometryVector3.dot(v, unitAxis);
  return {
    x: v.x - dot * unitAxis.x,
    y: v.y - dot * unitAxis.y,
    z: v.z - dot * unitAxis.z,
  };
}

function projectUnitPerp(v: IAutoMovieVector3, unitAxis: IAutoMovieVector3): IAutoMovieVector3 {
  const p: IAutoMovieVector3 = projectPerp(v, unitAxis);
  const len: number = AutoMovieGeometryVector3.length(p);
  if (len > 1e-8) return AutoMovieGeometryVector3.scale(p, 1 / len);
  const fallback: IAutoMovieVector3 = Math.abs(unitAxis.x) < 0.9
    ? { x: 1, y: 0, z: 0 }
    : { x: 0, y: 1, z: 0 };
  const q: IAutoMovieVector3 = projectPerp(fallback, unitAxis);
  return AutoMovieGeometryVector3.normalize(q);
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
