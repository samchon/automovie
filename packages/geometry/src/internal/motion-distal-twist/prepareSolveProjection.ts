import { prepareClampJointToSkeletonOf } from "../joint-rom/prepareClampJointToSkeletonOf";
import type { IOwnedJointClamp } from "../joint-rom/IOwnedJointClamp";
import type { IClamp } from "../joint-rom/IClamp";
import { AutoMovieGeometryJointRomOperations } from "../../operations/AutoMovieGeometryJointRomOperations";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryMotionDistalTwistOperations } from "../../operations/AutoMovieGeometryMotionDistalTwistOperations";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type {
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieSwingTwistResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryMotionDistalTwist } from "../../motion/chain/AutoMovieGeometryMotionDistalTwist";
import type { AutoMovieGeometryMotionWristChord } from "../../motion/chain/AutoMovieGeometryMotionWristChord";
import { AutoMovieGeometryMotionJointProjection } from "../../motion/chain/AutoMovieGeometryMotionJointProjection";
import type { AutoMovieGeometryMotionJointProjectionReader } from "../../motion/chain/AutoMovieGeometryMotionJointProjectionReader";

import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "../../operations/AutoMovieGeometryJointRomOperations";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;

import type { Harmonic } from "./Harmonic";
import type { IEffectorHarmonic } from "./IEffectorHarmonic";
import type { IMiss } from "./IMiss";
import type { IReading } from "./IReading";
import type { ISolution } from "./ISolution";
import type { PairReader } from "./PairReader";
import { TIE } from "./TIE";
import { prepareEffectorHarmonic } from "./prepareEffectorHarmonic";
import { prepareMissed } from "./prepareMissed";
import { sinusoidAt } from "./sinusoidAt";

const prepareFlexedCeiling = AutoMovieGeometryJointRomOperations.prepareFlexedCeiling;
const prepareToClinicalAngle = AutoMovieGeometryJointRomOperations.prepareToClinicalAngle;
type IHarmonic = AutoMovieGeometryKinematicsOperations.IHarmonic;
const prepareHarmonic = AutoMovieGeometryKinematicsOperations.prepareHarmonic;
const sinusoidZeros = AutoMovieGeometryMotionDistalTwistOperations.sinusoidZeros;

/**
 * Prepare the solves of one chain, optionally retaining only the selected
 * candidate's actual projection.
 */
export function prepareSolveProjection(
  props: AutoMovieGeometryMotionDistalTwist.IBody,
  paired: boolean,
): (request: AutoMovieGeometryMotionDistalTwist.IRequest) => ISolution {
  // Each joint's clamp, handed in by a sweep that resolved it once for all
  // its candidates, or prepared once per skeleton and bone.
  const clampLower: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    props.clamps?.lower ??
    prepareClampJointToSkeletonOf(
      props.lower,
      props.skeleton,
    );
  const clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    props.clamps?.effector ??
    prepareClampJointToSkeletonOf(
      props.effector,
      props.skeleton,
    );

  // Precompute constant twist range bounds when clampLower is a native plain
  // box clamp without a flexed twist ceiling (true for all canonical forearms).
  let fixedLow: number | undefined;
  let fixedHigh: number | undefined;
  let fixedFNull: boolean = false;
  let fixedFMin: number = 0;
  let fixedFMax: number = 0;
  let fixedANull: boolean = false;
  let fixedAMin: number = 0;
  let fixedAMax: number = 0;
  let fixedTNull: boolean = false;
  let fixedHasPlainBox: boolean = false;
  const ownedLower: IOwnedJointClamp | undefined = (clampLower as IClamp).owned;
  if (ownedLower !== undefined && ownedLower.producer === clampLower) {
    const c: IAutoMovieJointConstraint | null | undefined =
      ownedLower.constraint;
    if (
      c !== null &&
      c !== undefined &&
      (c.swingTwist === undefined || c.swingTwist === null) &&
      (c.swingDeg === undefined || c.swingDeg === null) &&
      prepareFlexedCeiling(c, "twist") === null &&
      prepareFlexedCeiling(c, "abduction") === null
    ) {
      fixedHasPlainBox = true;
      fixedFNull = c.flexion === null;
      fixedFMin = c.flexion === null ? 0 : c.flexion.min;
      fixedFMax = c.flexion === null ? 0 : c.flexion.max;
      fixedANull = c.abduction === null;
      fixedAMin = c.abduction === null ? 0 : c.abduction.min;
      fixedAMax = c.abduction === null ? 0 : c.abduction.max;
      fixedTNull = c.twist === null;
      if (c.twist === null) {
        fixedLow = 0;
        fixedHigh = 0;
      } else {
        fixedLow = c.twist.min;
        fixedHigh = c.twist.max;
      }
    }
  }

  const preparedProject:
    | IAutoMoviePrepareJointRotationProjection.IProjector
    | undefined =
    props.projectEffector === undefined
      ? AutoMovieGeometryMotionJointProjection.prepare({
          domain: {
            bone: props.effector,
            constraint: readJointRomConstraint(
              props.effector,
              props.skeleton.bones.find(
                (record: IAutoMovieBone): boolean =>
                  record.bone === props.effector,
              )?.constraint ?? null,
            ),
          },
          basis: props.effectorBasis,
          frame: props.effectorFrame,
          clamp: clampEffector,
        })
      : undefined;
  const project: AutoMovieGeometryMotionJointProjectionReader =
    (preparedProject ?? props.projectEffector)!;
  const projectWithQuaternion: PairReader | undefined =
    props.projectEffectorWithQuaternion ?? preparedProject?.withQuaternion;
  const composeEffector: AutoMovieGeometryKinematicsJointRotation.IComposer =
    AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      props.effectorBasis,
      props.effectorFrame,
    );
  const rest: IAutoMovieQuaternion = props.effectorRest;
  const restInverse: IAutoMovieQuaternion =
    props.effectorRestInverse ??
    AutoMovieGeometryQuaternion.inverse(rest);
  const lowerRotation: AutoMovieGeometryKinematicsJointRotation.IComposer =
    props.composeLower ??
    AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      props.lowerBasis,
      props.lowerFrame,
    );
  const decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
      props.lowerBasis,
      props.lowerFrame,
    );
  const splitTwist: (
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistResult =
    AutoMovieGeometryMath.prepareDecomposeSwingTwist(props.lowerBasis.twist);
  const toClinical: (rig: number | null) => number | null =
    prepareToClinicalAngle(props.lowerFrame?.twist);
  const restTwist: number | null = toClinical(0);

  // How far the effector, clamped to its range, shows its asked rotation.
  const chord: AutoMovieGeometryMotionWristChord | undefined =
    projectWithQuaternion?.chord;
  const e: IAutoMovieJointAxes = props.effectorBasis;
  const fixed: AutoMovieGeometryMotionDistalTwist.IPrepared =
    props.preparedEffector ??
    AutoMovieGeometryMotionDistalTwist.prepare({
      effectorRest: props.effectorRest,
      effectorBasis: e,
      effectorFrame: props.effectorFrame,
    });
  const forAxis: (n: IAutoMovieVector3) => IHarmonic = (
    n: IAutoMovieVector3,
  ): IHarmonic => prepareHarmonic(n, props.lowerBasis.twist);
  // Explicit F·A·T reads twist from minus the flexion/abduction matrix
  // entry and the flexion diagonal, as the inverse chart does.
  const charted: boolean = e.rotationOrder === "flexion-abduction-twist";
  const distal: boolean = e.twistPlacement === "distal";
  const readAbduction: IEffectorHarmonic | undefined = charted
    ? undefined
    : prepareEffectorHarmonic(forAxis, e.abduction, fixed.abduction());
  const readFlexion: IEffectorHarmonic | undefined =
    charted || !distal
      ? prepareEffectorHarmonic(forAxis, e.flexion, fixed.flexion())
      : undefined;
  const { cosine, sine }: AutoMovieGeometryMotionDistalTwist.IZero = fixed.zero();
  const missed: (local: IAutoMovieQuaternion) => IMiss = prepareMissed(
    project,
    projectWithQuaternion,
    composeEffector,
    paired,
  );
  return (request: AutoMovieGeometryMotionDistalTwist.IRequest): ISolution => {
    const placed: IAutoMovieQuaternion | undefined = request.effectorBaseRotation;
    const effectorRest: IAutoMovieQuaternion = placed ?? rest;
    const effectorRestInverse: IAutoMovieQuaternion =
      placed === undefined
        ? restInverse
        : AutoMovieGeometryQuaternion.inverse(placed);
    const reqJoint: IAutoMovieJointPose = request.joint;
    const reqAbove: IAutoMovieQuaternion = request.above;
    const reqRot: IAutoMovieQuaternion = request.rotation;
    const abx: number = reqAbove.x;
    const aby: number = reqAbove.y;
    const abz: number = reqAbove.z;
    const abw: number = reqAbove.w;
    const rtx: number = reqRot.x;
    const rty: number = reqRot.y;
    const rtz: number = reqRot.z;
    const rtw: number = reqRot.w;
    const erx: number = effectorRestInverse.x;
    const ery: number = effectorRestInverse.y;
    const erz: number = effectorRestInverse.z;
    const erw: number = effectorRestInverse.w;

    let baseF: number | null = reqJoint.flexion;
    let baseA: number | null = reqJoint.abduction;
    if (fixedHasPlainBox) {
      if (baseF !== null)
        baseF = fixedFNull
          ? 0
          : baseF < fixedFMin
            ? fixedFMin
            : baseF > fixedFMax
              ? fixedFMax
              : baseF;
      if (baseA !== null)
        baseA = fixedANull
          ? 0
          : baseA < fixedAMin
            ? fixedAMin
            : baseA > fixedAMax
              ? fixedAMax
              : baseA;
    }

    function clampedAt(twist: number): IAutoMovieJointPose {
      if (fixedHasPlainBox) {
        const ct: number = fixedTNull
          ? 0
          : twist < fixedLow!
            ? fixedLow!
            : twist > fixedHigh!
              ? fixedHigh!
              : twist;
        return {
          bone: reqJoint.bone,
          flexion: baseF,
          abduction: baseA,
          twist: ct,
        };
      }
      return clampLower({ ...reqJoint, twist });
    }

    let articulatedCached: IAutoMovieQuaternion | undefined;
    let neededCached: IAutoMovieQuaternion | undefined;
    let lastLow: IAutoMovieQuaternion | undefined;
    function getArticulated(): IAutoMovieQuaternion {
      return (articulatedCached ??=
        request.readArticulated?.() ?? lowerRotation(reqJoint));
    }
    function multiplyInvAboveLowerRot(
      low: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion {
      // Inline inverse(above * low) * reqRot: AutoMovieGeometryQuaternion.inverse
      // returns the unit-normalized conjugate `conj(p) / |p|`.
      const lx: number = low.x;
      const ly: number = low.y;
      const lz: number = low.z;
      const lw: number = low.w;
      const px: number = abw * lx + abx * lw + aby * lz - abz * ly;
      const py: number = abw * ly - abx * lz + aby * lw + abz * lx;
      const pz: number = abw * lz + abx * ly - aby * lx + abz * lw;
      const pw: number = abw * lw - abx * lx - aby * ly - abz * lz;
      const pSq: number = px * px + py * py + pz * pz + pw * pw;
      let ix: number;
      let iy: number;
      let iz: number;
      let iw: number;
      if (pSq > 1e-300 && pSq < 1e300) {
        const invLen: number = 1 / Math.sqrt(pSq);
        ix = -px * invLen;
        iy = -py * invLen;
        iz = -pz * invLen;
        iw = pw * invLen;
      } else {
        const invQ: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse({
          x: px,
          y: py,
          z: pz,
          w: pw,
        });
        ix = invQ.x;
        iy = invQ.y;
        iz = invQ.z;
        iw = invQ.w;
      }
      return {
        x: iw * rtx + ix * rtw + iy * rtz - iz * rty,
        y: iw * rty - ix * rtz + iy * rtw + iz * rtx,
        z: iw * rtz + ix * rty - iy * rtx + iz * rtw,
        w: iw * rtw - ix * rtx - iy * rty - iz * rtz,
      };
    }
    function getNeeded(): IAutoMovieQuaternion {
      return (neededCached ??= multiplyInvAboveLowerRot(getArticulated()));
    }

    function effectorOf(joint: IAutoMovieJointPose): IAutoMovieQuaternion {
      // The same three coordinates on this fixed basis/frame compose the
      // original articulation, so its already completed needed rotation is exact.
      const unchanged: boolean =
        Object.is(joint.flexion, reqJoint.flexion) &&
        Object.is(joint.abduction, reqJoint.abduction) &&
        Object.is(joint.twist, reqJoint.twist);
      let cx: number;
      let cy: number;
      let cz: number;
      let cw: number;
      if (unchanged) {
        const carried: IAutoMovieQuaternion = getNeeded();
        lastLow = articulatedCached;
        cx = carried.x;
        cy = carried.y;
        cz = carried.z;
        cw = carried.w;
      } else {
        const low: IAutoMovieQuaternion = lowerRotation(joint);
        lastLow = low;
        const lx: number = low.x;
        const ly: number = low.y;
        const lz: number = low.z;
        const lw: number = low.w;
        const px: number = abw * lx + abx * lw + aby * lz - abz * ly;
        const py: number = abw * ly - abx * lz + aby * lw + abz * lx;
        const pz: number = abw * lz + abx * ly - aby * lx + abz * lw;
        const pw: number = abw * lw - abx * lx - aby * ly - abz * lz;
        const pSq: number = px * px + py * py + pz * pz + pw * pw;
        let ix: number;
        let iy: number;
        let iz: number;
        let iw: number;
        if (pSq > 1e-300 && pSq < 1e300) {
          const invLen: number = 1 / Math.sqrt(pSq);
          ix = -px * invLen;
          iy = -py * invLen;
          iz = -pz * invLen;
          iw = pw * invLen;
        } else {
          const invQ: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse({
            x: px,
            y: py,
            z: pz,
            w: pw,
          });
          ix = invQ.x;
          iy = invQ.y;
          iz = invQ.z;
          iw = invQ.w;
        }
        cx = iw * rtx + ix * rtw + iy * rtz - iz * rty;
        cy = iw * rty - ix * rtz + iy * rtw + iz * rtx;
        cz = iw * rtz + ix * rty - iy * rtx + iz * rtw;
        cw = iw * rtw - ix * rtx - iy * rty - iz * rtz;
      }
      const ex: number = erw * cx + erx * cw + ery * cz - erz * cy;
      const ey: number = erw * cy - erx * cz + ery * cw + erz * cx;
      const ez: number = erw * cz + erx * cy - ery * cx + erz * cw;
      const ew: number = erw * cw - erx * cx - ery * cy - erz * cz;
      const sq: number = ex * ex + ey * ey + ez * ez + ew * ew;
      if (sq > 1e-300 && sq < 1e300) {
        const inv: number = 1 / Math.sqrt(sq);
        return { x: ex * inv, y: ey * inv, z: ez * inv, w: ew * inv };
      }
      return AutoMovieGeometryQuaternion.normalize({
        x: ex,
        y: ey,
        z: ez,
        w: ew,
      });
    }

    // A continued solve starts from its supplied reference twist (Tolani,
    // Goswami and Badler 2000), skipping held/splitTwist/decomposeLower work.
    let asked: number;
    if (request.reference !== undefined) {
      asked = request.reference;
    } else {
      const articulated: IAutoMovieQuaternion = getArticulated();
      const needed: IAutoMovieQuaternion = getNeeded();
      const held: IAutoMovieQuaternion =
        request.readHeldRotation?.() ??
        AutoMovieGeometryQuaternion.multiply(
          effectorRest,
          composeEffector(request.effector),
        );
      const { twist }: IAutoMovieSwingTwistResult =
        splitTwist(
          AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(
              needed,
              request.readHeldInverse?.(held) ??
                AutoMovieGeometryQuaternion.inverse(held),
            ),
          ),
        );
      asked =
        decomposeLower(
          AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(articulated, twist),
          ),
        ).twist ?? 0;
    }
    const askedJoint: IAutoMovieJointPose = clampedAt(asked);
    const start: number = askedJoint.twist ?? 0;

    // Evaluate the starting twist first: a start the effector shows within TIE
    // can be neither beaten nor tied by a twist nearer to itself, so skip
    // untwisted/K/harmonic setup and range clamping completely.
    const startJoint: IAutoMovieJointPose =
      start === asked ? askedJoint : clampedAt(start);
    const startRead: IMiss = missed(effectorOf(startJoint));
    const startLow: IAutoMovieQuaternion | undefined = lastLow;
    // A native box with a single admissible twist has no other candidate
    // or crossing. Coupled and foreign clamps still take the full search.
    if (
      (startRead.miss <= TIE && startJoint.twist === start) ||
      (fixedHasPlainBox && fixedLow === fixedHigh)
    )
      return {
        joint: startJoint,
        projection: startRead.projection,
        lowerQuaternion: startLow,
      };

    let chosen: number = start;
    let chosenJoint: IAutoMovieJointPose = startJoint;
    let chosenRead: IMiss = startRead;
    let chosenLow: IAutoMovieQuaternion | undefined = startLow;

    // K: the request seen from the mid bone's articulation before its twist.
    const articulated: IAutoMovieQuaternion = getArticulated();
    const needed: IAutoMovieQuaternion = getNeeded();
    const untwisted: IAutoMovieQuaternion =
      request.readUntwisted?.() ??
      lowerRotation({ ...request.joint, twist: restTwist });
    // Both raw readers still ran. Equal components on this query's unchanged
    // above/request give the same original multiply-inverse-multiply result.
    const sameRawRotation: boolean =
      Object.is(articulated.x, untwisted.x) &&
      Object.is(articulated.y, untwisted.y) &&
      Object.is(articulated.z, untwisted.z) &&
      Object.is(articulated.w, untwisted.w);
    const K: IAutoMovieQuaternion = sameRawRotation
      ? needed
      : AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.inverse(
            AutoMovieGeometryQuaternion.multiply(request.above, untwisted),
          ),
          request.rotation,
        );
    const x: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      K,
      e.flexion,
    );
    const flexion: IHarmonic | undefined = readFlexion?.(placed);
    const abduction: IHarmonic | undefined = readAbduction?.(placed);
    let P: Harmonic;
    let Q: Harmonic;
    if (charted) {
      P = flexion!(AutoMovieGeometryQuaternion.rotateVector(K, e.abduction));
      Q = flexion!(x);
    } else if (distal) {
      P = abduction!(x);
      Q = abduction!(AutoMovieGeometryQuaternion.rotateVector(K, e.abduction));
    } else {
      P = abduction!(x);
      Q = flexion!(x);
    }
    const pSign: number = charted ? -1 : 1;
    const p0: number = pSign * P[0];
    const p1: number = pSign * P[1];
    const p2: number = pSign * P[2];
    const q0: number = Q[0];
    const q1: number = Q[1];
    const q2: number = Q[2];
    const A: number = p0 * cosine - q0 * sine;
    const B: number = p1 * cosine - q1 * sine;
    const C: number = p2 * cosine - q2 * sine;

    // The forearm's range, and the clinical twist of each solution inside it.
    const low: number = fixedLow ?? (clampedAt(-1e6).twist ?? 0);
    const high: number = fixedHigh ?? (clampedAt(1e6).twist ?? 0);
    const E: Harmonic = [A, B, C];
    const zeros: number[] = sinusoidZeros(E);

    // A continued solve keeps the start's basin (Tolani, Goswami and Badler
    // 2000: the feasible value nearest the previous solution), the basin of
    // the effector's twist share `φ = atan2(E, G)` beyond its clinical zero,
    // `E = R sin φ` the equation above and `G = R cos φ`: the wrist cannot
    // twist, so it misses its request by `|φ|` before its own range clamps.
    // `|φ|` peaks where `φ` is a half turn (the equation's root with `G < 0`)
    // and where `φ` turns back away from zero (`E G' - G E' = 0`, itself
    // first-order in the twist), so those twists bound the start's basin, in
    // closed form. Its least, at its other root, its other turning twist or a
    // range end it meets, sets the tolerance by the actual miss. The
    // least miss over every candidate jumps from one end of the range to the
    // other where an unreachable request's two ends cross, between two frames,
    // and a descent over sparse candidates hops a peak between neighbours;
    // the basin moves with the request instead.
    if (request.reference !== undefined) {
      const g0: number = p0 * sine + q0 * cosine;
      const g1: number = p1 * sine + q1 * cosine;
      const g2: number = p2 * sine + q2 * cosine;
      const G: Harmonic = [g0, g1, g2];
      // E G' - G E' = k0 + k1 cos r + k2 sin r (both first-order sinusoids).
      const t0: number = B * g2 - C * g1;
      const t1: number = A * g2 - g0 * C;
      const t2: number = g0 * B - A * g1;
      const turning: Harmonic = [t0, t1, t2];
      const peaks: number[] = [];
      const troughs: number[] = [];
      for (const r of zeros) {
        const g: number = sinusoidAt(G, r);
        if (g !== 0)
          (g < 0 ? peaks : troughs).push(toClinical((r * 180) / Math.PI) ?? 0);
      }
      for (const r of sinusoidZeros(turning)) {
        // φ' = -(E G' - G E') / R², so φ'' there has the sign of
        // k1 sin r - k2 cos r: a peak of |φ| where it and φ differ in sign.
        const cos: number = Math.cos(r);
        const sin: number = Math.sin(r);
        const side: number =
          Math.atan2(A + B * cos + C * sin, g0 + g1 * cos + g2 * sin) *
          (t1 * sin - t2 * cos);
        if (side !== 0)
          (side < 0 ? peaks : troughs).push(
            toClinical((r * 180) / Math.PI) ?? 0,
          );
      }
      let below: number = -Infinity;
      let above: number = Infinity;
      for (const peak of peaks) {
        const under: number = peak + 360 * Math.floor((start - peak) / 360);
        below = Math.max(below, under);
        above = Math.min(above, under + 360);
      }
      const from: number = Math.max(low, below);
      const to: number = Math.min(high, above);
      const basin: number[] = [start];
      if (from === low) basin.push(low);
      if (to === high) basin.push(high);
      for (const trough of troughs) {
        const alias: number = trough - 360 * Math.round((trough - start) / 360);
        if (alias >= from && alias <= to) basin.push(alias);
      }
      // A twist listed twice reads the same miss again: it neither beats nor,
      // at its own distance, ties more nearly than it did.
      for (const twist of basin) {
        if (twist === chosen) continue;
        // A candidate the chord bound puts beyond the best miss and a second
        // tie width (the candidates' own rounding reserve below) can neither
        // win nor tie, so its projection is not read.
        const joint: IAutoMovieJointPose = clampedAt(twist);
        const demand: IAutoMovieQuaternion = effectorOf(joint);
        const lowQ: IAutoMovieQuaternion | undefined = lastLow;
        if (chord !== undefined) {
          const outside: number = chosenRead.miss + 2 * TIE;
          if (chord(demand) > outside * outside) continue;
        }
        const read: IMiss = missed(demand);
        if (
          read.miss < chosenRead.miss ||
          (read.miss === chosenRead.miss &&
            Math.abs(twist - start) < Math.abs(chosen - start))
        ) {
          chosen = twist;
          chosenJoint = joint;
          chosenRead = read;
          chosenLow = lowQ;
        }
      }
      const ceiling: number = chosenRead.miss + TIE;
      if (startRead.miss <= ceiling)
        return {
          joint: startJoint,
          projection: startRead.projection,
          lowerQuaternion: startLow,
        };

      // Project the previous twist onto this branch's error band. At a simple
      // crossing its boundary approaches the start as the excess approaches
      // zero. Switching straight to the best candidate would jump in angle.
      // Dowell and Jarratt (1971) close the bracket from its two known scores.
      const direction: number = Math.sign(chosen - start);
      const travel: number = Math.abs(chosen - start);
      function readAt(distance: number): IReading {
        const joint: IAutoMovieJointPose = clampedAt(
          start + direction * distance,
        );
        const demand: IAutoMovieQuaternion = effectorOf(joint);
        return { distance, joint, read: missed(demand), low: lastLow };
      }
      let inside: IReading | undefined;
      const { high: inBand } = AutoMovieGeometryMath.bracketedCrossing({
        f: (distance: number): number => {
          const reading: IReading = readAt(distance);
          const error: number = reading.read.miss - ceiling;
          if (error <= 0) inside = reading;
          return error;
        },
        past: (error: number): boolean => error <= 0,
        low: 0,
        high: travel,
        known: {
          low: startRead.miss - ceiling,
          high: chosenRead.miss - ceiling,
        },
        tolerance: (TIE * 180) / Math.PI,
      });
      if (inBand === travel)
        return {
          joint: chosenJoint,
          projection: chosenRead.projection,
          lowerQuaternion: chosenLow,
        };
      // A boundary short of the travel is the last distance the crossing read
      // inside the band.
      const { joint, read, low: boundaryLow }: IReading =
        inside !== undefined && inside.distance === inBand
          ? inside
          : readAt(inBand);
      return {
        joint,
        projection: read.projection,
        lowerQuaternion: boundaryLow,
      };
    }

    const middle: number = (low + high) / 2;
    // A candidate that clamps to a twist already read is the same pose: the
    // same miss, never strictly nearer, so it is not read again.
    const read: number[] = [startJoint.twist ?? 0];
    for (let index: number = 0; index < 2 + zeros.length; ++index) {
      let twist: number;
      if (index === 0) twist = low;
      else if (index === 1) twist = high;
      else {
        const clinical: number = toClinical((zeros[index - 2]! * 180) / Math.PI) ??
          0;
        twist = clinical - 360 * Math.round((clinical - middle) / 360);
      }
      const joint: IAutoMovieJointPose = clampedAt(twist);
      const clamped: number = joint.twist ?? 0;
      let seen: boolean = false;
      for (let i: number = 0; i < read.length; ++i) {
        if (read[i] === clamped) {
          seen = true;
          break;
        }
      }
      if (seen) continue;
      read.push(clamped);
      // Miss is nonnegative. Once the incumbent is inside the tie width,
      // only a strictly nearer twist can replace it, even with zero miss.
      if (
        chosenRead.miss <= TIE &&
        Math.abs(clamped - start) >= Math.abs((chosenJoint.twist ?? 0) - start)
      ) continue;
      const demand: IAutoMovieQuaternion = effectorOf(joint);
      const lowQ: IAutoMovieQuaternion | undefined = lastLow;
      if (chord !== undefined) {
        // A candidate beyond even the nearest-start tie cannot win. Reserve
        // a second tie width for the original normalized Hamilton/atan2 score's
        // rounding. The lower bound is squared, so this needs no angle read.
        const outside: number = chosenRead.miss + 2 * TIE;
        if (chord(demand) > outside * outside) continue;
      }
      const missing: IMiss = missed(demand);
      if (
        missing.miss < chosenRead.miss - TIE ||
        (Math.abs(missing.miss - chosenRead.miss) <= TIE &&
          Math.abs(clamped - start) <
            Math.abs((chosenJoint.twist ?? 0) - start))
      ) {
        chosenJoint = joint;
        chosenRead = missing;
        chosenLow = lowQ;
      }
    }
    return {
      joint: chosenJoint,
      projection: chosenRead.projection,
      lowerQuaternion: chosenLow,
    };
  };
}
