import { clampJointToSkeletonOwnsConstraint } from "../joint-rom/clampJointToSkeletonOwnsConstraint";
import type { IOwnedJointClamp } from "../joint-rom/IOwnedJointClamp";
import type { IClamp } from "../joint-rom/IClamp";
import { borrowClampJoint } from "../joint-rom/borrowClampJoint";
import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryRotationOperations } from "../../operations/AutoMovieGeometryRotationOperations";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieAxisFrame,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { AutoMovieGeometryMotionWristChord } from "../../motion/chain/AutoMovieGeometryMotionWristChord";
import type { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import type { AutoMovieGeometryMotionJointProjectionPairReader } from "../../motion/chain/AutoMovieGeometryMotionJointProjectionPairReader";
import { prepareCardinalWristChord } from "../distal-twist/prepareCardinalWristChord";
import type { IJointClamp } from "../joint-projection/IJointClamp";
import type { IJointProjectionClamp } from "../joint-projection/IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "../joint-projection/IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "../joint-projection/IJointProjectionScorer";
import type { IJointRotationCoefficientReader } from "../joint-projection/IJointRotationCoefficientReader";
import { axisSlot } from "../joint-projection/axisSlot";
import { prepareClampKeepsJointReading } from "../joint-projection/prepareClampKeepsJointReading";
import { prepareJointProjectionClamp } from "../joint-projection/prepareJointProjectionClamp";
import { prepareJointProjectionScores } from "../joint-projection/prepareJointProjectionScores";
import { prepareJointRotationCoefficientDots } from "../joint-projection/prepareJointRotationCoefficientDots";
import { preparePairJointProjection } from "../joint-projection/preparePairJointProjection";
import { prepareReadJointProjectionClamp } from "../joint-projection/prepareReadJointProjectionClamp";
import { prepareSolveJointByCoordinateSweep } from "../joint-projection/prepareSolveJointByCoordinateSweep";

import {
  prepareBilinearAngleBoxCandidates,
  type IPreparedBilinearAngleBoxCandidates,
} from "../rotation/bilinearAngleBoxCandidates/index";

import type { ICoordinate } from "./ICoordinate";

const prepareFlexedCeiling = AutoMovieGeometryJointRomOperations.prepareFlexedCeiling;
const prepareToRigAngle = AutoMovieGeometryJointRomOperations.prepareToRigAngle;
const prepareAdmitPreparedJointInto = AutoMovieGeometryKinematicsOperations.prepareAdmitPreparedJointInto;
const ORDINARY_QUATERNION_SQUARED_MAX = AutoMovieGeometryRotationOperations.ORDINARY_QUATERNION_SQUARED_MAX;
const ORDINARY_QUATERNION_SQUARED_MIN = AutoMovieGeometryRotationOperations.ORDINARY_QUATERNION_SQUARED_MIN;
const DEG2RAD = AutoMovieGeometryQuaternion.DEG2RAD;
const RAD2DEG = AutoMovieGeometryRotationOperations.RAD2DEG;
const quaternionNormalizationDivisor = AutoMovieGeometryRotationOperations.quaternionNormalizationDivisor;

const MODULE_COMPOSE_SCRATCH: Float64Array = new Float64Array(4);
const MODULE_LOCAL_SCRATCH: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const MODULE_DOT_SCRATCH: Float64Array = new Float64Array(4);
// Re-entrancy-guarded overwritten candidate-pair scratch (Proposal 7).
let modulePairsScratch: number[] | undefined = [];

/**
 * Prepare projection into a joint's clinical rotation domain.
 */
export function jointProjectionPrepare(
  props: AutoMovieGeometryMotionJointProjection.IProps,
): IAutoMoviePrepareJointRotationProjection.IProjector {
  const constraint: IAutoMovieJointRotationDomain["constraint"] =
    props.domain.constraint;
  const boneName: AutoMovieHumanoidBone = props.domain.bone;
  // The joint's three coordinates, each with its range, its reading in a pose
  // and its rig angle.
  const coordinates: readonly ICoordinate[] = [
    {
      axis: "flexion",
      range: constraint?.flexion ?? null,
      read: (joint: IAutoMovieJointPose): number | null => joint.flexion,
      toRig: prepareToRigAngle(props.frame?.flexion),
    },
    {
      axis: "abduction",
      range: constraint?.abduction ?? null,
      read: (joint: IAutoMovieJointPose): number | null => joint.abduction,
      toRig: prepareToRigAngle(props.frame?.abduction),
    },
    {
      axis: "twist",
      range: constraint?.twist ?? null,
      read: (joint: IAutoMovieJointPose): number | null => joint.twist,
      toRig: prepareToRigAngle(props.frame?.twist),
    },
  ];
  const immobile: AutoMovieClinicalAxis[] = coordinates
    .filter((each: ICoordinate): boolean => each.range === null)
    .map((each: ICoordinate): AutoMovieClinicalAxis => each.axis);
  const fixed: IAutoMovieJointPose = {
    bone: boneName,
    flexion: constraint?.flexion?.min ?? 0,
    abduction: constraint?.abduction?.min ?? 0,
    twist: constraint?.twist?.min ?? 0,
  };
  const moving: ICoordinate[] = coordinates.filter(
    ({ range }: ICoordinate): boolean =>
      range !== null && range.max > range.min,
  );
  const mobile: AutoMovieClinicalAxis[] = moving.map(
    (each: ICoordinate): AutoMovieClinicalAxis => each.axis,
  );
  const box: boolean =
    constraint !== null &&
    (constraint.swingTwist === undefined || constraint.swingTwist === null) &&
    (constraint.swingDeg === undefined || constraint.swingDeg === null) &&
    coordinates.every(
      ({ range }: ICoordinate): boolean =>
        range === null || range.min <= range.max,
    ) &&
    mobile.length <= 2;
  const ranges: IAutoMovieAngleRange[] = box
    ? moving.map(({ range, toRig }: ICoordinate): IAutoMovieAngleRange => {
        const a: number = toRig(range!.min)!;
        const b: number = toRig(range!.max)!;
        return { min: Math.min(a, b), max: Math.max(a, b) };
      })
    : [];
  const order: readonly AutoMovieClinicalAxis[] =
    props.basis.rotationOrder === "flexion-abduction-twist"
      ? ["flexion", "abduction", "twist"]
      : props.basis.twistPlacement === "distal"
        ? ["abduction", "flexion", "twist"]
        : ["twist", "abduction", "flexion"];

  const coefficientDots: IJointRotationCoefficientReader | null =
    box && mobile.length > 0
      ? prepareJointRotationCoefficientDots({
          basis: props.basis,
          frame: props.frame,
          immobile,
          mobile,
          fixed,
          order,
        })
      : null;
  const candidateBox: IPreparedBilinearAngleBoxCandidates | null =
    box && mobile.length > 0
      ? prepareBilinearAngleBoxCandidates([
          ranges[0]!,
          ranges[1] ?? { min: 0, max: 0 },
        ])
      : null;

  // One composer and one inverse reader serve every query.
  const composeInto: (
    rows: Float64Array,
    at: number,
    flexion: number | null,
    abduction: number | null,
    twist: number | null,
  ) => void = prepareAdmitPreparedJointInto({
    axes: props.basis,
    basis: props.basis,
    frame: props.frame,
  });
  const compose: AutoMovieGeometryKinematicsJointRotation.IComposer = (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ): IAutoMovieQuaternion => {
    composeInto(
      MODULE_COMPOSE_SCRATCH,
      0,
      joint.flexion,
      joint.abduction,
      joint.twist,
    );
    return {
      x: MODULE_COMPOSE_SCRATCH[0]!,
      y: MODULE_COMPOSE_SCRATCH[1]!,
      z: MODULE_COMPOSE_SCRATCH[2]!,
      w: MODULE_COMPOSE_SCRATCH[3]!,
    };
  };
  const readJointRotation: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
      props.basis,
      props.frame,
    );
  const scoreBox: IJointProjectionScorer | null =
    box && mobile.length > 0
      ? prepareJointProjectionScores(
          mobile,
          compose,
          props.frame,
          composeInto,
          props.basis,
        )
      : null;
  const chord: AutoMovieGeometryMotionWristChord | undefined =
    box &&
    constraint !== null &&
    constraint.twist === null &&
    mobile.length === 2 &&
    mobile[0] === "flexion" &&
    mobile[1] === "abduction" &&
    (props.frame?.twist?.neutral ?? 0) === 0 &&
    clampJointToSkeletonOwnsConstraint(props.clamp, constraint)
      ? prepareCardinalWristChord(props.basis, ranges[0]!, ranges[1]!)
      : undefined;

  const first: ICoordinate | undefined = moving[0];
  const second: ICoordinate | undefined = moving[1];
  const readClamp: (raw: IAutoMovieJointPose) => IJointProjectionClamp =
    prepareJointProjectionClamp(props);
  const pair: (
    joint: IAutoMovieJointPose,
    requested: boolean,
    quaternion?: IAutoMovieQuaternion,
  ) => IJointProjectionEvaluation = preparePairJointProjection(compose);
  const keeps: (
    shown: IAutoMovieJointPose,
    raw: IAutoMovieJointPose,
  ) => boolean = prepareClampKeepsJointReading(props.frame);
  const sweep: ReturnType<typeof prepareSolveJointByCoordinateSweep> | null =
    box && first === undefined
      ? null
      : prepareSolveJointByCoordinateSweep({
          frame: props.frame,
          compose,
          composeInto,
        });

  // Precomputed inline clinical zeros & rig conversions for the native box fast path.
  const fFrame: IAutoMovieAxisFrame | undefined = props.frame?.flexion;
  const aFrame: IAutoMovieAxisFrame | undefined = props.frame?.abduction;
  const tFrame: IAutoMovieAxisFrame | undefined = props.frame?.twist;
  const zeroF: number =
    fFrame !== undefined ? fFrame.sign * 0 + fFrame.neutral : 0;
  const zeroA: number =
    aFrame !== undefined ? aFrame.sign * 0 + aFrame.neutral : 0;
  const zeroT: number =
    tFrame !== undefined ? tFrame.sign * 0 + tFrame.neutral : 0;

  const canFastBox: boolean =
    first !== undefined &&
    coefficientDots !== null &&
    candidateBox !== null &&
    scoreBox !== null;
  const firstSlot: 0 | 1 | 2 =
    first !== undefined ? axisSlot(first.axis) : 0;
  const firstAxisFrame: IAutoMovieAxisFrame | undefined =
    firstSlot === 0 ? fFrame : firstSlot === 1 ? aFrame : tFrame;
  const firstHasFrame: boolean = firstAxisFrame !== undefined;
  const firstNeutral: number = firstHasFrame ? firstAxisFrame!.neutral : 0;
  const firstSign: number = firstHasFrame ? firstAxisFrame!.sign : 1;

  const hasSecond: boolean = second !== undefined;
  const secondSlot: 0 | 1 | 2 =
    second !== undefined ? axisSlot(second.axis) : 0;
  const secondAxisFrame: IAutoMovieAxisFrame | undefined = !hasSecond
    ? undefined
    : secondSlot === 0
      ? fFrame
      : secondSlot === 1
        ? aFrame
        : tFrame;
  const secondHasFrame: boolean = secondAxisFrame !== undefined;
  const secondNeutral: number = secondHasFrame ? secondAxisFrame!.neutral : 0;
  const secondSign: number = secondHasFrame ? secondAxisFrame!.sign : 1;

  // Interior SVD short-circuit metadata for narrow-span 2-DOF joints whose
  // clamp owns the domain constraint without flexed ceilings (e.g. wrists,
  // necks, ankles): when the unconstrained SVD maximizer lies strictly inside
  // the box with distinct singular values, no corner or boundary candidate can
  // beat or tie it within GAMMA, bypassing full 14-candidate enumeration.
  const canInteriorSvd: boolean =
    canFastBox &&
    hasSecond &&
    constraint !== null &&
    clampJointToSkeletonOwnsConstraint(props.clamp, constraint) &&
    prepareFlexedCeiling(constraint, "abduction") === null &&
    prepareFlexedCeiling(constraint, "twist") === null &&
    ranges[0]!.min < ranges[0]!.max &&
    ranges[1]!.min < ranges[1]!.max &&
    ranges[0]!.max - ranges[0]!.min < 180 &&
    ranges[1]!.max - ranges[1]!.min < 180 &&
    Math.abs(ranges[0]!.min) <= 1024 &&
    Math.abs(ranges[0]!.max) <= 1024 &&
    Math.abs(ranges[1]!.min) <= 1024 &&
    Math.abs(ranges[1]!.max) <= 1024;
  const svdOwnedClamp: IJointClamp | undefined = canInteriorSvd
    ? props.clamp
    : undefined;
  const svdXMin: number = canInteriorSvd ? ranges[0]!.min : 0;
  const svdXMax: number = canInteriorSvd ? ranges[0]!.max : 0;
  const svdYMin: number = canInteriorSvd ? ranges[1]!.min : 0;
  const svdYMax: number = canInteriorSvd ? ranges[1]!.max : 0;
  const svdXLow: number = svdXMin + 1e-4;
  const svdXHigh: number = svdXMax - 1e-4;
  const svdYLow: number = svdYMin + 1e-4;
  const svdYHigh: number = svdYMax - 1e-4;
  const halfDeg2Rad: number = DEG2RAD * 0.5;
  const svdX0Cos: number = canInteriorSvd ? Math.cos(svdXMin * halfDeg2Rad) : 1;
  const svdX0Sin: number = canInteriorSvd ? Math.sin(svdXMin * halfDeg2Rad) : 0;
  const svdX1Cos: number = canInteriorSvd ? Math.cos(svdXMax * halfDeg2Rad) : 1;
  const svdX1Sin: number = canInteriorSvd ? Math.sin(svdXMax * halfDeg2Rad) : 0;
  const svdY0Cos: number = canInteriorSvd ? Math.cos(svdYMin * halfDeg2Rad) : 1;
  const svdY0Sin: number = canInteriorSvd ? Math.sin(svdYMin * halfDeg2Rad) : 0;
  const svdY1Cos: number = canInteriorSvd ? Math.cos(svdYMax * halfDeg2Rad) : 1;
  const svdY1Sin: number = canInteriorSvd ? Math.sin(svdYMax * halfDeg2Rad) : 0;

  // The unconstrained phases add for X and subtract for Y. Their complex
  // products point along the full angles modulo one turn. For spans below
  // 180 degrees each valid direction lies inside both boundary half-planes.
  // Components of the scaled products have magnitude <= 8. Keep a 1e-10
  // cross-product guard for rounding and use the original lift near edges.
  function prepareOutside(
    cos0: number,
    sin0: number,
    cos1: number,
    sin1: number,
  ): (x: number, y: number) => boolean {
    const c0: number = cos0 * cos0 - sin0 * sin0;
    const s0: number = 2 * cos0 * sin0;
    const c1: number = cos1 * cos1 - sin1 * sin1;
    const s1: number = 2 * cos1 * sin1;
    return (x: number, y: number): boolean =>
      c0 * y - s0 * x < -1e-10 || x * s1 - y * c1 < -1e-10;
  }
  const outsideX: ReturnType<typeof prepareOutside> | undefined =
    canInteriorSvd
      ? prepareOutside(svdX0Cos, svdX0Sin, svdX1Cos, svdX1Sin)
      : undefined;
  const outsideY: ReturnType<typeof prepareOutside> | undefined =
    canInteriorSvd
      ? prepareOutside(svdY0Cos, svdY0Sin, svdY1Cos, svdY1Sin)
      : undefined;

  // Along an edge the signed dot is a cos(t) + b sin(t) in half-angle
  // radians. Its derivative has at most one zero in this interval (< pi/2).
  // Equal nonzero signs therefore exclude an interior maximum of |dot|.
  // Each coefficient is bounded by 2 after matrix scaling. Mandate a
  // product well above roundoff or retain the original atan2 and alias test.
  function mayTurn(
    a: number,
    b: number,
    cos0: number,
    sin0: number,
    cos1: number,
    sin1: number,
  ): boolean {
    return (b * cos0 - a * sin0) * (b * cos1 - a * sin1) <= 1e-10;
  }

  // Cached unpacked native box clamp metadata keyed by liveClamp identity.
  let cachedClamp: IJointClamp | undefined;
  let cachedNative: boolean = false;
  let cachedAdmit: IJointProjectionClamp["admit"] | undefined;
  let cachedIsPlainBox: boolean = false;
  let cachedIsNull: boolean = false;
  let cachedFNull: boolean = true;
  let cachedFMin: number = 0;
  let cachedFMax: number = 0;
  let cachedANull: boolean = true;
  let cachedAMin: number = 0;
  let cachedAMax: number = 0;
  let cachedACeiling: ((flexion: number | null) => number) | null = null;
  let cachedTNull: boolean = true;
  let cachedTMin: number = 0;
  let cachedTMax: number = 0;
  let cachedTCeiling: ((flexion: number | null) => number) | null = null;

  function refreshClampCache(liveClamp: IJointClamp): void {
    cachedClamp = liveClamp;
    const owned: IOwnedJointClamp | undefined = (liveClamp as IClamp).owned;
    const isOwned: boolean =
      owned !== undefined && owned.producer === liveClamp;
    cachedNative = isOwned;
    cachedAdmit = undefined;
    if (!isOwned) {
      cachedIsPlainBox = false;
      cachedIsNull = false;
      return;
    }
    const c: IAutoMovieJointConstraint | null | undefined = owned!.constraint;
    if (c === null) {
      cachedIsPlainBox = true;
      cachedIsNull = true;
      return;
    }
    if (
      c !== undefined &&
      (c.swingTwist === undefined || c.swingTwist === null) &&
      (c.swingDeg === undefined || c.swingDeg === null)
    ) {
      cachedIsPlainBox = true;
      cachedIsNull = false;
      const fAllowed: IAutoMovieAngleRange | null = c.flexion;
      cachedFNull = fAllowed === null;
      cachedFMin = fAllowed !== null ? fAllowed.min : 0;
      cachedFMax = fAllowed !== null ? fAllowed.max : 0;

      const aAllowed: IAutoMovieAngleRange | null = c.abduction;
      cachedANull = aAllowed === null;
      cachedAMin = aAllowed !== null ? aAllowed.min : 0;
      cachedAMax = aAllowed !== null ? aAllowed.max : 0;

      // A hip's abduction and external-rotation ceilings rise with its flexion.
      cachedACeiling = prepareFlexedCeiling(c, "abduction");

      const tAllowed: IAutoMovieAngleRange | null = c.twist;
      cachedTNull = tAllowed === null;
      cachedTMin = tAllowed !== null ? tAllowed.min : 0;
      cachedTMax = tAllowed !== null ? tAllowed.max : 0;
      cachedTCeiling = prepareFlexedCeiling(c, "twist");
      return;
    }
    cachedIsPlainBox = false;
    cachedIsNull = false;
  }

  function getCachedAdmit(
    initial: IJointClamp,
    nativeInitial: boolean,
  ): IJointProjectionClamp["admit"] {
    if (cachedAdmit === undefined) {
      cachedAdmit = prepareReadJointProjectionClamp({
        props,
        initial,
        nativeInitial,
      });
    }
    return cachedAdmit;
  }

  /**
   * Every target owns its references, candidates and completed compositions.
   */
  function prepareEvaluate(
    requested: boolean,
  ): (rotation: IAutoMovieQuaternion) => IJointProjectionEvaluation {
    return (rotation: IAutoMovieQuaternion): IJointProjectionEvaluation => {
      const rx: number = rotation.x;
      const ry: number = rotation.y;
      const rz: number = rotation.z;
      const rw: number = rotation.w;
      let vx: number = rx;
      let vy: number = ry;
      let vz: number = rz;
      let vw: number = rw;
      let squared: number = rx * rx + ry * ry + rz * rz + rw * rw;
      if (
        squared < ORDINARY_QUATERNION_SQUARED_MIN ||
        squared > ORDINARY_QUATERNION_SQUARED_MAX
      ) {
        const divisor: number = quaternionNormalizationDivisor(rx, ry, rz, rw);
        if (divisor !== 1) {
          vx = rx / divisor;
          vy = ry / divisor;
          vz = rz / divisor;
          vw = rw / divisor;
          squared = vx * vx + vy * vy + vz * vz + vw * vw;
        }
      }
      const len: number = Math.sqrt(squared);
      let lx: number;
      let ly: number;
      let lz: number;
      let lw: number;
      if (len === 0) {
        lx = 0;
        ly = 0;
        lz = 0;
        lw = 1;
      } else {
        const inv: number = 1 / len;
        lx = vx * inv;
        ly = vy * inv;
        lz = vz * inv;
        lw = vw * inv;
      }

      MODULE_LOCAL_SCRATCH.x = lx;
      MODULE_LOCAL_SCRATCH.y = ly;
      MODULE_LOCAL_SCRATCH.z = lz;
      MODULE_LOCAL_SCRATCH.w = lw;
      const decomposed: IAutoMovieResolvedJointAngles =
        readJointRotation(MODULE_LOCAL_SCRATCH);
      const rawF: number | null = decomposed.flexion;
      const rawA: number | null = decomposed.abduction;
      const rawT: number | null = decomposed.twist;

      if (!canFastBox) {
        const local: IAutoMovieQuaternion = { x: lx, y: ly, z: lz, w: lw };
        const raw: IAutoMovieJointPose = {
          bone: boneName,
          flexion: rawF,
          abduction: rawA,
          twist: rawT,
        };
        const clamp: IJointProjectionClamp = readClamp(raw);
        return sweep === null
          ? pair(clamp.reference, requested)
          : sweep({ local, raw, clamp, requested });
      }

      const liveClamp: IJointClamp = props.clamp;
      if (liveClamp !== cachedClamp) refreshClampCache(liveClamp);

      if (cachedIsPlainBox) {
        let refF: number | null = rawF;
        let refA: number | null = rawA;
        let refT: number | null = rawT;
        if (!cachedIsNull) {
          if (refF !== null)
            refF = cachedFNull
              ? 0
              : refF < cachedFMin
                ? cachedFMin
                : refF > cachedFMax
                  ? cachedFMax
                  : refF;
          if (refA !== null) {
            if (cachedANull) refA = 0;
            else {
              const maxA: number =
                cachedACeiling === null ? cachedAMax : cachedACeiling(refF);
              refA = refA < cachedAMin ? cachedAMin : refA > maxA ? maxA : refA;
            }
          }
          if (refT !== null) {
            if (cachedTNull) refT = 0;
            else {
              const maxT: number =
                cachedTCeiling === null ? cachedTMax : cachedTCeiling(refF);
              refT = refT < cachedTMin ? cachedTMin : refT > maxT ? maxT : refT;
            }
          }
        }

        // A reading its clamp leaves as it is lies inside the box already: it
        // composes the asked rotation itself, no admitted articulation is
        // nearer than none away, and it is the reference every tie keeps.
        if (
          Math.abs((refF ?? zeroF) - (rawF ?? zeroF)) <= 1e-9 &&
          Math.abs((refA ?? zeroA) - (rawA ?? zeroA)) <= 1e-9 &&
          Math.abs((refT ?? zeroT) - (rawT ?? zeroT)) <= 1e-9
        ) {
          const joint: IAutoMovieJointPose = {
            bone: boneName,
            flexion: refF,
            abduction: refA,
            twist: refT,
          };
          if (!requested) return joint;
          composeInto(MODULE_COMPOSE_SCRATCH, 0, refF, refA, refT);
          return {
            joint,
            quaternion: {
              x: MODULE_COMPOSE_SCRATCH[0]!,
              y: MODULE_COMPOSE_SCRATCH[1]!,
              z: MODULE_COMPOSE_SCRATCH[2]!,
              w: MODULE_COMPOSE_SCRATCH[3]!,
            },
          };
        }

        coefficientDots!.fillMatrix(
          refF,
          refA,
          refT,
          lx,
          ly,
          lz,
          lw,
          MODULE_DOT_SCRATCH,
        );
        const r0Raw: number | null =
          firstSlot === 0 ? refF : firstSlot === 1 ? refA : refT;
        const refRig0: number =
          r0Raw === null
            ? 0
            : firstHasFrame
              ? (r0Raw - firstNeutral) / firstSign
              : r0Raw;
        let refRig1: number = 0;
        if (hasSecond) {
          const r1Raw: number | null =
            secondSlot === 0 ? refF : secondSlot === 1 ? refA : refT;
          refRig1 =
            r1Raw === null
              ? 0
              : secondHasFrame
                ? (r1Raw - secondNeutral) / secondSign
                : r1Raw;
        }
        const borrowedPairs: number[] | undefined = modulePairsScratch;
        modulePairsScratch = undefined;
        const pairsBuf: number[] = borrowedPairs ?? [];
        try {
          const m00: number = MODULE_DOT_SCRATCH[0]!;
          const m01: number = MODULE_DOT_SCRATCH[1]!;
          const m10: number = MODULE_DOT_SCRATCH[2]!;
          const m11: number = MODULE_DOT_SCRATCH[3]!;
          let pairs: number[] | null = null;
          if (canInteriorSvd && liveClamp === svdOwnedClamp) {
            const scale: number = Math.max(
              Math.abs(m00),
              Math.abs(m01),
              Math.abs(m10),
              Math.abs(m11),
            );
            if (scale > 0) {
              const invScale: number = 1 / scale;
              const ma: number = m00 * invScale;
              const mb: number = m01 * invScale;
              const mc: number = m10 * invScale;
              const md: number = m11 * invScale;
              const u1: number = ma + md;
              const v1: number = mc - mb;
              const u2: number = ma - md;
              const v2: number = mc + mb;
              const norm1Squared: number = u1 * u1 + v1 * v1;
              const norm2Squared: number = u2 * u2 + v2 * v2;
              if (norm1Squared > 1e-8 && norm2Squared > 1e-8) {
                const anchorX: number =
                  refRig0 < svdXMin
                    ? svdXMin
                    : refRig0 > svdXMax
                      ? svdXMax
                      : refRig0;
                const anchorY: number =
                  refRig1 < svdYMin
                    ? svdYMin
                    : refRig1 > svdYMax
                      ? svdYMax
                      : refRig1;
                const outside: boolean =
                  outsideX!(u1 * u2 - v1 * v2, u1 * v2 + v1 * u2) ||
                  outsideY!(u1 * u2 + v1 * v2, u1 * v2 - v1 * u2);
                let svdX: number = 0;
                let svdY: number = 0;
                if (!outside) {
                  const rotPhase: number = Math.atan2(v1, u1);
                  const refPhase: number = Math.atan2(v2, u2);
                  const rawX: number = (rotPhase + refPhase) * RAD2DEG;
                  const rawY: number = (refPhase - rotPhase) * RAD2DEG;
                  svdX = rawX + 360 * Math.round((anchorX - rawX) / 360);
                  svdY = rawY + 360 * Math.round((anchorY - rawY) / 360);
                }
                let directBest: number = -1;
                let directR0: number = 0;
                let directR1: number = 0;
                const margin: number = 1e-7;
                if (
                  !outside &&
                  svdX > svdXLow &&
                  svdX < svdXHigh &&
                  svdY > svdYLow &&
                  svdY < svdYHigh
                ) {
                  pairsBuf.length = 2;
                  pairsBuf[0] = svdX;
                  pairsBuf[1] = svdY;
                  pairs = pairsBuf;
                  directBest =
                    0.5 * (Math.sqrt(norm1Squared) +
                    Math.sqrt(norm2Squared));
                  directR0 = svdX;
                  directR1 = svdY;
                } else if (norm1Squared > 1e-2 && norm2Squared > 1e-2) {
                  // Boundary-clamped non-singular 2-DOF box: use the exact same
                  // invScale-normalized entries (ma, mb, mc, md) as
                  // `prepareBilinearBox` for bit-exact edge atan2 parity,
                  // calling atan2 only on edges able to beat/tie the best corner.
                  const a0: number = ma * svdX0Cos + mc * svdX0Sin;
                  const b0: number = mb * svdX0Cos + md * svdX0Sin;
                  const a1: number = ma * svdX1Cos + mc * svdX1Sin;
                  const b1: number = mb * svdX1Cos + md * svdX1Sin;
                  const c0: number = ma * svdY0Cos + mb * svdY0Sin;
                  const d0: number = mc * svdY0Cos + md * svdY0Sin;
                  const c1: number = ma * svdY1Cos + mb * svdY1Sin;
                  const d1: number = mc * svdY1Cos + md * svdY1Sin;

                  const s00: number = Math.abs(a0 * svdY0Cos + b0 * svdY0Sin);
                  const s01: number = Math.abs(a0 * svdY1Cos + b0 * svdY1Sin);
                  const s10: number = Math.abs(a1 * svdY0Cos + b1 * svdY0Sin);
                  const s11: number = Math.abs(a1 * svdY1Cos + b1 * svdY1Sin);
                  const sSvd: number =
                    !outside &&
                    svdX >= svdXMin &&
                    svdX <= svdXMax &&
                    svdY >= svdYMin &&
                    svdY <= svdYMax
                      ? 0.5 * (Math.sqrt(norm1Squared) + Math.sqrt(norm2Squared))
                      : -1;

                  let best: number = s00 > s01 ? s00 : s01;
                  if (s10 > best) best = s10;
                  if (s11 > best) best = s11;
                  if (sSvd > best) best = sSvd;

                  let e0Score: number = -1;
                  let e0Opt: number = 0;
                  const e0Bound: number = Math.sqrt(a0 * a0 + b0 * b0);
                  if (
                    e0Bound >= best - margin && (a0 !== 0 || b0 !== 0) &&
                    mayTurn(a0, b0, svdY0Cos, svdY0Sin, svdY1Cos, svdY1Sin)
                  ) {
                    const raw: number = 2 * Math.atan2(b0, a0) * RAD2DEG;
                    const opt: number =
                      raw + 360 * Math.round((anchorY - raw) / 360);
                    if (opt >= svdYMin && opt <= svdYMax) {
                      e0Score = e0Bound;
                      e0Opt = opt;
                      if (e0Bound > best) best = e0Bound;
                    }
                  }

                  let e1Score: number = -1;
                  let e1Opt: number = 0;
                  const e1Bound: number = Math.sqrt(a1 * a1 + b1 * b1);
                  if (
                    e1Bound >= best - margin && (a1 !== 0 || b1 !== 0) &&
                    mayTurn(a1, b1, svdY0Cos, svdY0Sin, svdY1Cos, svdY1Sin)
                  ) {
                    const raw: number = 2 * Math.atan2(b1, a1) * RAD2DEG;
                    const opt: number =
                      raw + 360 * Math.round((anchorY - raw) / 360);
                    if (opt >= svdYMin && opt <= svdYMax) {
                      e1Score = e1Bound;
                      e1Opt = opt;
                      if (e1Bound > best) best = e1Bound;
                    }
                  }

                  let e2Score: number = -1;
                  let e2Opt: number = 0;
                  const e2Bound: number = Math.sqrt(c0 * c0 + d0 * d0);
                  if (
                    e2Bound >= best - margin && (c0 !== 0 || d0 !== 0) &&
                    mayTurn(c0, d0, svdX0Cos, svdX0Sin, svdX1Cos, svdX1Sin)
                  ) {
                    const raw: number = 2 * Math.atan2(d0, c0) * RAD2DEG;
                    const opt: number =
                      raw + 360 * Math.round((anchorX - raw) / 360);
                    if (opt >= svdXMin && opt <= svdXMax) {
                      e2Score = e2Bound;
                      e2Opt = opt;
                      if (e2Bound > best) best = e2Bound;
                    }
                  }

                  let e3Score: number = -1;
                  let e3Opt: number = 0;
                  const e3Bound: number = Math.sqrt(c1 * c1 + d1 * d1);
                  if (
                    e3Bound >= best - margin && (c1 !== 0 || d1 !== 0) &&
                    mayTurn(c1, d1, svdX0Cos, svdX0Sin, svdX1Cos, svdX1Sin)
                  ) {
                    const raw: number = 2 * Math.atan2(d1, c1) * RAD2DEG;
                    const opt: number =
                      raw + 360 * Math.round((anchorX - raw) / 360);
                    if (opt >= svdXMin && opt <= svdXMax) {
                      e3Score = e3Bound;
                      e3Opt = opt;
                      if (e3Bound > best) best = e3Bound;
                    }
                  }

                  if (best > margin) {
                    const keep: number = best - margin;
                    pairsBuf.length = 0;
                    if (sSvd >= keep) pairsBuf.push(svdX, svdY);
                    if (s00 >= keep) pairsBuf.push(svdXMin, svdYMin);
                    if (s01 >= keep) pairsBuf.push(svdXMin, svdYMax);
                    if (s10 >= keep) pairsBuf.push(svdXMax, svdYMin);
                    if (s11 >= keep) pairsBuf.push(svdXMax, svdYMax);
                    if (e0Score >= keep) pairsBuf.push(svdXMin, e0Opt);
                    if (e1Score >= keep) pairsBuf.push(svdXMax, e1Opt);
                    if (e2Score >= keep) pairsBuf.push(e2Opt, svdYMin);
                    if (e3Score >= keep) pairsBuf.push(e3Opt, svdYMax);
                    pairs = pairsBuf;
                    if (pairsBuf.length === 2) {
                      directBest = best;
                      directR0 = pairsBuf[0]!;
                      directR1 = pairsBuf[1]!;
                    }
                  }
                }
                // Unique proven maximizer: when the clamped reference scores
                // strictly below `directBest - margin`, no tie is possible, so
                // compose the winning pose once and bypass `runScore` entirely.
                if (directBest > margin && !cachedIsNull) {
                  let rc0: number;
                  let rs0: number;
                  if (refRig0 === svdXMin) {
                    rc0 = svdX0Cos;
                    rs0 = svdX0Sin;
                  } else if (refRig0 === svdXMax) {
                    rc0 = svdX1Cos;
                    rs0 = svdX1Sin;
                  } else {
                    const h0: number = refRig0 * halfDeg2Rad;
                    rc0 = Math.cos(h0);
                    rs0 = Math.sin(h0);
                  }
                  let rc1: number;
                  let rs1: number;
                  if (refRig1 === svdYMin) {
                    rc1 = svdY0Cos;
                    rs1 = svdY0Sin;
                  } else if (refRig1 === svdYMax) {
                    rc1 = svdY1Cos;
                    rs1 = svdY1Sin;
                  } else {
                    const h1: number = refRig1 * halfDeg2Rad;
                    rc1 = Math.cos(h1);
                    rs1 = Math.sin(h1);
                  }
                  const refScore: number = Math.abs(
                    rc0 * (ma * rc1 + mb * rs1) +
                      rs0 * (mc * rc1 + md * rs1),
                  );
                  if (refScore < directBest - margin) {
                    let cf: number | null = refF;
                    let ca: number | null = refA;
                    let ct: number | null = refT;
                    const v0: number = firstHasFrame
                      ? firstSign * directR0 + firstNeutral
                      : directR0;
                    if (firstSlot === 0) cf = v0;
                    else if (firstSlot === 1) ca = v0;
                    else ct = v0;
                    const v1: number = secondHasFrame
                      ? secondSign * directR1 + secondNeutral
                      : directR1;
                    if (secondSlot === 0) cf = v1;
                    else if (secondSlot === 1) ca = v1;
                    else ct = v1;
                    if (cf !== null)
                      cf = cachedFNull
                        ? 0
                        : cf < cachedFMin
                          ? cachedFMin
                          : cf > cachedFMax
                            ? cachedFMax
                            : cf;
                    if (ca !== null)
                      ca = cachedANull
                        ? 0
                        : ca < cachedAMin
                          ? cachedAMin
                          : ca > cachedAMax
                            ? cachedAMax
                            : ca;
                    if (ct !== null)
                      ct = cachedTNull
                        ? 0
                        : ct < cachedTMin
                          ? cachedTMin
                          : ct > cachedTMax
                            ? cachedTMax
                            : ct;
                    const joint: IAutoMovieJointPose = {
                      bone: boneName,
                      flexion: cf,
                      abduction: ca,
                      twist: ct,
                    };
                    if (!requested) return joint;
                    composeInto(MODULE_COMPOSE_SCRATCH, 0, cf, ca, ct);
                    return {
                      joint,
                      quaternion: {
                        x: MODULE_COMPOSE_SCRATCH[0]!,
                        y: MODULE_COMPOSE_SCRATCH[1]!,
                        z: MODULE_COMPOSE_SCRATCH[2]!,
                        w: MODULE_COMPOSE_SCRATCH[3]!,
                      },
                    };
                  }
                }
              }
            }
          }
          if (pairs === null) {
            pairs = candidateBox!.fromScalarsFlat(
              m00,
              m01,
              m10,
              m11,
              refRig0,
              refRig1,
              pairsBuf,
            );
          }
          if (pairs !== null) {
            return scoreBox!.scoreScalar!(
              lx,
              ly,
              lz,
              lw,
              boneName,
              refF,
              refA,
              refT,
              pairs,
              props,
              liveClamp,
              requested,
              m00,
              m01,
              m10,
              m11,
              refRig0,
              refRig1,
            );
          }
        } finally {
          if (borrowedPairs !== undefined) modulePairsScratch = borrowedPairs;
        }
        const local: IAutoMovieQuaternion = { x: lx, y: ly, z: lz, w: lw };
        const raw: IAutoMovieJointPose = {
          bone: boneName,
          flexion: rawF,
          abduction: rawA,
          twist: rawT,
        };
        const reference: IAutoMovieJointPose = {
          bone: boneName,
          flexion: refF,
          abduction: refA,
          twist: refT,
        };
        const admit: IJointProjectionClamp["admit"] = getCachedAdmit(
          liveClamp,
          true,
        );
        const clamp: IJointProjectionClamp = {
          props,
          initial: liveClamp,
          nativeInitial: true,
          admit,
          reference,
        };
        return sweep!({ local, raw, clamp, requested });
      }

      // Foreign or coupled clamp path: admit using already-read liveClamp.
      const local: IAutoMovieQuaternion = { x: lx, y: ly, z: lz, w: lw };
      const raw: IAutoMovieJointPose = {
        bone: boneName,
        flexion: rawF,
        abduction: rawA,
        twist: rawT,
      };
      const admit: IJointProjectionClamp["admit"] = getCachedAdmit(
        liveClamp,
        cachedNative,
      );
      const reference: IAutoMovieJointPose = admit(liveClamp, raw);
      const clamp: IJointProjectionClamp = {
        props,
        initial: liveClamp,
        nativeInitial: cachedNative,
        admit,
        reference,
      };
      if (keeps(reference, raw)) return pair(reference, requested);
      coefficientDots!.fillMatrix(
        reference.flexion,
        reference.abduction,
        reference.twist,
        lx,
        ly,
        lz,
        lw,
        MODULE_DOT_SCRATCH,
      );
      const r0Raw: number | null =
        firstSlot === 0
          ? reference.flexion
          : firstSlot === 1
            ? reference.abduction
            : reference.twist;
      const refRig0: number =
        r0Raw === null
          ? 0
          : firstHasFrame
            ? (r0Raw - firstNeutral) / firstSign
            : r0Raw;
      let refRig1: number = 0;
      if (hasSecond) {
        const r1Raw: number | null =
          secondSlot === 0
            ? reference.flexion
            : secondSlot === 1
              ? reference.abduction
              : reference.twist;
        refRig1 =
          r1Raw === null
            ? 0
            : secondHasFrame
              ? (r1Raw - secondNeutral) / secondSign
              : r1Raw;
      }
      const borrowedPairs: number[] | undefined = modulePairsScratch;
      modulePairsScratch = undefined;
      const pairsBuf: number[] = borrowedPairs ?? [];
      try {
        const pairs: number[] | null = candidateBox!.fromScalarsFlat(
          MODULE_DOT_SCRATCH[0]!,
          MODULE_DOT_SCRATCH[1]!,
          MODULE_DOT_SCRATCH[2]!,
          MODULE_DOT_SCRATCH[3]!,
          refRig0,
          refRig1,
          pairsBuf,
        );
        if (pairs !== null)
          return scoreBox!(local, reference, pairs, clamp, requested);
      } finally {
        if (borrowedPairs !== undefined) modulePairsScratch = borrowedPairs;
      }
      return sweep!({ local, raw, clamp, requested });
    };
  }

  /**
   * The paired projection, carrying its independently admitted bound.
   */
  const withQuaternion: AutoMovieGeometryMotionJointProjectionPairReader &
    AutoMovieGeometryMotionJointProjection.IChorded = Object.assign(
    prepareEvaluate(true) as (
      rotation: IAutoMovieQuaternion,
    ) => IAutoMoviePrepareJointRotationProjection.IProjection,
    { chord },
  );
  const swivelCandidates: NonNullable<
    IAutoMoviePrepareJointRotationProjection.IProjector["swivelCandidates"]
  > =
    box && mobile.length === 2
      ? (
          cosine: IAutoMovieQuaternion,
          sine: IAutoMovieQuaternion,
        ): IAutoMoviePrepareJointRotationProjection.ISwivelCandidates =>
          borrowClampJoint(props.clamp) === undefined
            ? null
            : coefficientDots!.swivels(fixed, cosine, sine)
      : (): null => null;
  return Object.assign(
    prepareEvaluate(false) as (
      rotation: IAutoMovieQuaternion,
    ) => IAutoMovieJointPose,
    { withQuaternion, swivelCandidates },
  );
}
