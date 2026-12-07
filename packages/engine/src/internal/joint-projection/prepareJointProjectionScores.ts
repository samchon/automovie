import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieFlexedAbduction,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import type { IClamp } from "../joint-rom/IClamp";
import type { IOwnedJointClamp } from "../joint-rom/IOwnedJointClamp";
import { ORDINARY_QUATERNION_SQUARED_MAX } from "../rotation/ORDINARY_QUATERNION_SQUARED_MAX";
import { ORDINARY_QUATERNION_SQUARED_MIN } from "../rotation/ORDINARY_QUATERNION_SQUARED_MIN";
import { quaternionNormalizationDivisor } from "../rotation/quaternionNormalizationDivisor";
import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import { GAMMA } from "./GAMMA";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "./IJointProjectionScorer";

interface IScoreScratch {
  capacity: number;
  bones: AutoMovieHumanoidBone[];
  joints: (IAutoMovieJointPose | undefined)[];
  f: (number | null)[];
  a: (number | null)[];
  t: (number | null)[];
  qx: Float64Array;
  qy: Float64Array;
  qz: Float64Array;
  qw: Float64Array;
  value: Float64Array;
  error: Float64Array;
  distance: Float64Array;
  qBuf: Float64Array;
}

function createScratch(capacity: number): IScoreScratch {
  return {
    capacity,
    bones: new Array<AutoMovieHumanoidBone>(capacity),
    joints: new Array<IAutoMovieJointPose | undefined>(capacity),
    f: new Array<number | null>(capacity),
    a: new Array<number | null>(capacity),
    t: new Array<number | null>(capacity),
    qx: new Float64Array(capacity),
    qy: new Float64Array(capacity),
    qz: new Float64Array(capacity),
    qw: new Float64Array(capacity),
    value: new Float64Array(capacity),
    error: new Float64Array(capacity),
    distance: new Float64Array(capacity),
    qBuf: new Float64Array(4),
  };
}

function axisSlot(axis: AutoMovieClinicalAxis): 0 | 1 | 2 {
  return axis === "flexion" ? 0 : axis === "abduction" ? 1 : 2;
}

function clampAxisScalar(
  angle: number | null,
  allowed: IAutoMovieAngleRange | null,
): number | null {
  if (angle === null) return null;
  if (allowed === null) return 0;
  return angle < allowed.min
    ? allowed.min
    : angle > allowed.max
      ? allowed.max
      : angle;
}

/**
 * Rank the analytic box projector's admitted candidates under the
 * normalized-dot, summation-error and nearest-reference tie policy. The query
 * supplies the completed finite candidate pairs, its reference and clamp and
 * the local target.
 *
 * Selected joints and requested raw quaternion copies stay independent. A
 * candidate admitted again is skipped before it is composed and scored.
 */
export function prepareJointProjectionScores(
  mobile: readonly AutoMovieClinicalAxis[],
  compose: IJointComposer,
  frame: IAutoMovieRestFrame | undefined,
  composeInto?: (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void,
): IJointProjectionScorer {
  const axis0: IPrepareClinicalAxisClinicalAxis = prepareClinicalAxis(
    frame,
    mobile[0]!,
  );
  const slot0: 0 | 1 | 2 = axisSlot(mobile[0]!);
  const zero0: number = axis0.zero;
  const toClinical0: (angle: number) => number = axis0.clinical;
  const hasSecond: boolean = mobile.length > 1;
  const axis1: IPrepareClinicalAxisClinicalAxis | undefined = hasSecond
    ? prepareClinicalAxis(frame, mobile[1]!)
    : undefined;
  const slot1: 0 | 1 | 2 = hasSecond ? axisSlot(mobile[1]!) : 0;
  const zero1: number = axis1 !== undefined ? axis1.zero : 0;
  const toClinical1: ((angle: number) => number) | undefined = axis1?.clinical;
  const oneMinusGamma: number = 1 - GAMMA;
  const errorFloor: number = 4 * Number.MIN_VALUE;
  let pool: IScoreScratch | undefined = createScratch(32);

  function scoreSlot(
    buf: IScoreScratch,
    k: number,
    localX: number,
    localY: number,
    localZ: number,
    localW: number,
    bone: AutoMovieHumanoidBone,
    f: number | null,
    a: number | null,
    t: number | null,
    jointObj: IAutoMovieJointPose | undefined,
    dist: number,
  ): void {
    const qBuf: Float64Array = buf.qBuf;
    let x: number;
    let y: number;
    let z: number;
    let w: number;
    if (composeInto !== undefined) {
      composeInto(qBuf, 0, f, a, t);
      x = qBuf[0]!;
      y = qBuf[1]!;
      z = qBuf[2]!;
      w = qBuf[3]!;
    } else {
      const q: IAutoMovieQuaternion = compose(
        jointObj ?? { flexion: f, abduction: a, twist: t },
      );
      x = q.x;
      y = q.y;
      z = q.z;
      w = q.w;
    }
    let na: number = x;
    let nb: number = y;
    let nc: number = z;
    let nd: number = w;
    let squared: number = x * x + y * y + z * z + w * w;
    if (
      squared < ORDINARY_QUATERNION_SQUARED_MIN ||
      squared > ORDINARY_QUATERNION_SQUARED_MAX
    ) {
      const divisor: number = quaternionNormalizationDivisor(x, y, z, w);
      if (divisor !== 1) {
        na = x / divisor;
        nb = y / divisor;
        nc = z / divisor;
        nd = w / divisor;
        squared = na * na + nb * nb + nc * nc + nd * nd;
      }
    }
    const len: number = Math.sqrt(squared);
    let nx: number;
    let ny: number;
    let nz: number;
    let nw: number;
    if (len === 0) {
      nx = 0;
      ny = 0;
      nz = 0;
      nw = 1;
    } else {
      const inv: number = 1 / len;
      nx = na * inv;
      ny = nb * inv;
      nz = nc * inv;
      nw = nd * inv;
    }
    const px: number = localX * nx;
    const py: number = localY * ny;
    const pz: number = localZ * nz;
    const pw: number = localW * nw;
    let dotSum: number = 0;
    dotSum += px;
    dotSum += py;
    dotSum += pz;
    dotSum += pw;
    let mag: number = 0;
    mag += Math.abs(px);
    mag += Math.abs(py);
    mag += Math.abs(pz);
    mag += Math.abs(pw);
    buf.bones[k] = bone;
    buf.joints[k] = jointObj;
    buf.f[k] = f;
    buf.a[k] = a;
    buf.t[k] = t;
    buf.qx[k] = x;
    buf.qy[k] = y;
    buf.qz[k] = z;
    buf.qw[k] = w;
    buf.value[k] = Math.abs(dotSum);
    buf.error[k] = (GAMMA * mag) / oneMinusGamma + errorFloor;
    buf.distance[k] = dist;
  }

  return (
    local: IAutoMovieQuaternion,
    reference: IAutoMovieJointPose,
    pairs: readonly number[],
    clamp: IJointProjectionClamp,
    requested: boolean,
  ): IJointProjectionEvaluation => {
    const maxCandidates: number = 1 + (pairs.length >> 1);
    const buf: IScoreScratch =
      pool !== undefined && pool.capacity >= maxCandidates
        ? pool
        : createScratch(Math.max(32, maxCandidates));
    const borrowed: boolean = buf === pool;
    if (borrowed) pool = undefined;
    let count: number = 0;
    try {
      const localX: number = local.x;
      const localY: number = local.y;
      const localZ: number = local.z;
      const localW: number = local.w;
      const refBone: AutoMovieHumanoidBone = reference.bone;
      const refF: number | null = reference.flexion;
      const refA: number | null = reference.abduction;
      const refT: number | null = reference.twist;
      const origin0: number =
        (slot0 === 0 ? refF : slot0 === 1 ? refA : refT) ?? zero0;
      const origin1: number = hasSecond
        ? (slot1 === 0 ? refF : slot1 === 1 ? refA : refT) ?? zero1
        : 0;
      const {
        bones,
        joints,
        f: candF,
        a: candA,
        t: candT,
        qx,
        qy,
        qz,
        qw,
        value: candVal,
        error: candErr,
        distance: candDist,
      }: IScoreScratch = buf;

      scoreSlot(
        buf,
        0,
        localX,
        localY,
        localZ,
        localW,
        refBone,
        refF,
        refA,
        refT,
        reference,
        0,
      );
      count = 1;
      let maxVal: number = candVal[0]!;
      let maxErr: number = candErr[0]!;

      for (let pair: number = 0; pair < pairs.length; pair += 2) {
        let cf: number | null = refF;
        let ca: number | null = refA;
        let ct: number | null = refT;
        const v0: number = toClinical0(pairs[pair]!);
        if (slot0 === 0) cf = v0;
        else if (slot0 === 1) ca = v0;
        else ct = v0;
        if (hasSecond) {
          const v1: number = toClinical1!(pairs[pair + 1]!);
          if (slot1 === 0) cf = v1;
          else if (slot1 === 1) ca = v1;
          else ct = v1;
        }

        const liveClamp: IJointClamp = clamp.props.clamp;
        const owned: IOwnedJointClamp | undefined = (liveClamp as IClamp).owned;
        const constraint: IAutoMovieJointConstraint | null | undefined =
          owned !== undefined && owned.producer === liveClamp
            ? owned.constraint
            : undefined;
        let admittedBone: AutoMovieHumanoidBone;
        let admittedJoint: IAutoMovieJointPose | undefined;
        if (
          constraint === null ||
          (constraint !== undefined &&
            (constraint.swingTwist === undefined ||
              constraint.swingTwist === null) &&
            (constraint.swingDeg === undefined || constraint.swingDeg === null))
        ) {
          if (constraint !== null) {
            cf = clampAxisScalar(cf, constraint.flexion);
            const aAllowed: IAutoMovieAngleRange | null = constraint.abduction;
            if (ca === null) ca = null;
            else if (aAllowed === null) ca = 0;
            else {
              let maxA: number = aAllowed.max;
              const flexed: IAutoMovieFlexedAbduction | null | undefined =
                constraint.abductionFlexed;
              if (flexed !== undefined && flexed !== null) {
                const raised: number = Math.min(
                  1,
                  Math.max(0, (cf ?? 0) / flexed.flexion),
                );
                if (raised !== 0)
                  maxA = aAllowed.max + (flexed.max - aAllowed.max) * raised;
              }
              ca = ca < aAllowed.min ? aAllowed.min : ca > maxA ? maxA : ca;
            }
            ct = clampAxisScalar(ct, constraint.twist);
          }
          admittedBone = refBone;
          admittedJoint = undefined;
        } else {
          const admitted: IAutoMovieJointPose = clamp.admit(liveClamp, {
            bone: refBone,
            flexion: cf,
            abduction: ca,
            twist: ct,
          });
          admittedBone = admitted.bone;
          cf = admitted.flexion;
          ca = admitted.abduction;
          ct = admitted.twist;
          admittedJoint = admitted;
        }

        let duplicate: boolean = false;
        for (let k: number = 0; k < count; ++k) {
          if (
            bones[k] === admittedBone &&
            Object.is(candF[k], cf) &&
            Object.is(candA[k], ca) &&
            Object.is(candT[k], ct)
          ) {
            duplicate = true;
            break;
          }
        }
        if (duplicate) continue;

        const d0: number =
          ((slot0 === 0 ? cf : slot0 === 1 ? ca : ct) ?? zero0) - origin0;
        let distance: number = d0 * d0;
        if (hasSecond) {
          const d1: number =
            ((slot1 === 0 ? cf : slot1 === 1 ? ca : ct) ?? zero1) - origin1;
          distance += d1 * d1;
        }
        scoreSlot(
          buf,
          count,
          localX,
          localY,
          localZ,
          localW,
          admittedBone,
          cf,
          ca,
          ct,
          admittedJoint,
          distance,
        );
        if (candVal[count]! > maxVal) {
          maxVal = candVal[count]!;
          maxErr = candErr[count]!;
        }
        ++count;
      }

      const low: number = maxVal - maxErr;
      const high: number = maxVal + maxErr;
      let bestIndex: number = 0;
      let bestDistance: number = Infinity;
      for (let k: number = 0; k < count; ++k) {
        const val: number = candVal[k]!;
        const err: number = candErr[k]!;
        const dist: number = candDist[k]!;
        if (val + err >= low && high >= val - err && dist < bestDistance) {
          bestIndex = k;
          bestDistance = dist;
        }
      }
      const bestJoint: IAutoMovieJointPose =
        joints[bestIndex] ?? {
          bone: bones[bestIndex]!,
          flexion: candF[bestIndex]!,
          abduction: candA[bestIndex]!,
          twist: candT[bestIndex]!,
        };
      return requested
        ? {
            joint: bestJoint,
            quaternion: {
              x: qx[bestIndex]!,
              y: qy[bestIndex]!,
              z: qz[bestIndex]!,
              w: qw[bestIndex]!,
            },
          }
        : bestJoint;
    } finally {
      for (let k: number = 0; k < count; ++k) buf.joints[k] = undefined;
      if (borrowed || pool === undefined) pool = buf;
    }
  };
}
