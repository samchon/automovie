import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieDirections,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import { RIG_SHARE } from "../pose-solve/RIG_SHARE";
import type { ICurveKnot } from "./ICurveKnot";
import type { IRingChain } from "./IRingChain";
import type { ISweptRing } from "./ISweptRing";
import { readKnot } from "./readKnot";

/** Relative geometric tolerance for concurrency, equal radii, and transverse levers. */
const FLATNESS: number = 1e-9;
/** Minimum normalized branch projection |n·wStart| / |n| to fix a unique initial branch sign. */
const BRANCH_EPS: number = 1e-7;
/** Minimum squared cross-product |u×v|^2 for well-conditioned cone intersection. */
const AXIS_EPS: number = 1e-12;
/** Allowed roundoff below 0 in discriminant 1 - |p|^2 before declining as infeasible. */
const DISC_ROUNDING: number = 1e-12;
/** Minimum normalized rate determinant |w·(A×B)| / (||A|| ||B||) before declining near tangency. */
const DET_EPS: number = 1e-9;

interface ISphericalJoint {
  readonly coordinate: number;
  readonly stillValue: number;
  readonly unit: IAutoMovieVector3;
  /** Positive radians per coordinate unit. */
  readonly scale: number;
}

interface ISphericalOpenJoint extends ISphericalJoint {
  readonly round: number;
  readonly least: number;
  readonly most: number;
}

interface ISphericalSide {
  readonly upstream: readonly ISphericalJoint[];
  readonly open: ISphericalOpenJoint;
  readonly downstream: readonly ISphericalJoint[];
  readonly wTip0: IAutoMovieVector3;
}

interface ISphericalState {
  readonly values: readonly [number, number];
  readonly rates: readonly [number, number];
  readonly levers: readonly [number, number];

  /** Area between the movements of the end by one unit of each, square metres. */
  readonly whole: number;
}

interface IPreparedSphericalRing {
  /** The turns of all moving joints, from which the rates between two seconds are bounded. */
  readonly chain: IRingChain;

  /** Full revolution in coordinate units for each open coordinate in `open` order. */
  readonly rounds: readonly [number, number];
  /** Distance budget per scaled channel so lever0*|e0| + lever1*|e1| <= 0.5 * RIG_SHARE * tol. */
  readonly budget: number;
  /** Evaluate closed values, exact sided rates, and levers, unwrapping continuously against `anchor`. */
  readonly evaluate: (
    second: number,
    side: AutoMovieCompilerSide,
    anchor: readonly [number, number],
  ) => ISphericalState | string;
}

/**
 * Prepare a closed-form concurrent-hinge (spherical) ring solver from the shared initial
 * derivative sweep, or return `null` when the loop falls outside the certified spherical scope.
 *
 * Scope: all loop coordinates are revolutes, one open revolute lies on each exclusive side
 * with no dependent range (`by === null`), all moving axis lines pass through a common center `O`
 * verified via `v = ω × (linkOrigin - O)`, both sites share an equal nonzero radius `R > 0`
 * about `O` with nonzero transverse levers and full numeric held XYZ (and explicitly open turns),
 * and the initial pose at `still` is closed on a non-ambiguous branch (`|n · wStart| > 0`).
 */
export function prepareSphericalRing(
  rig: IAutoMovieResolvedRig,
  { hold }: Pick<IAutoMovieResolvedRig.ILoop, "hold">,
  open: readonly [number, number],
  { coordinates, still }: Pick<IAutoMovieResolvedPieces, "coordinates" | "still">,
  swept: ISweptRing,
  near: { readonly distance: number; readonly values: readonly [number, number] },
): IPreparedSphericalRing | null {
  const { cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { identity, multiply, rotateVector } = AutoMovieGeometryQuaternion;
  const add = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: a.x + b.x,
    y: a.y + b.y,
    z: a.z + b.z,
  });

  // 1. All coordinates on both exclusive sides must be revolutes, with one open per side
  //    and no dependent range on or driven by either open coordinate.
  for (const joint of swept.side0)
    if (rig.coordinates[joint.coordinate]!.motion !== "turn") return null;
  for (const joint of swept.side1)
    if (rig.coordinates[joint.coordinate]!.motion !== "turn") return null;
  if (rig.coordinates[open[0]]!.by !== null || rig.coordinates[open[1]]!.by !== null)
    return null;
  for (const coord of rig.coordinates) {
    if (coord.by !== null && (coord.by.coordinate === open[0] || coord.by.coordinate === open[1]))
      return null;
  }

  let openIdx0: number = -1;
  for (let i: number = 0; i < swept.side0.length; ++i) {
    if (open.includes(swept.side0[i]!.coordinate)) {
      if (openIdx0 >= 0) return null;
      openIdx0 = i;
    }
  }
  let openIdx1: number = -1;
  for (let i: number = 0; i < swept.side1.length; ++i) {
    if (open.includes(swept.side1[i]!.coordinate)) {
      if (openIdx1 >= 0) return null;
      openIdx1 = i;
    }
  }
  if (openIdx0 < 0 || openIdx1 < 0) return null;

  // 2. Full numeric held XYZ (composed in frame A) and turns explicitly open (omitted means held 0).
  const offset: [number, number, number] = [0, 0, 0];
  for (const [index, name] of (["x", "y", "z"] as const).entries()) {
    const stated: IAutoMovieDirections[typeof name] = hold[name];
    if (stated === undefined) {
      offset[index] = 0;
    } else if (stated.type === "held" && typeof stated.value === "number") {
      offset[index] = stated.value;
    } else {
      return null;
    }
  }
  for (const name of ["turnX", "turnY", "turnZ"] as const) {
    if (hold[name]?.type !== "open") return null;
  }

  const goal0: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.prepareCompose(swept.first.at)({
    position: { x: offset[0], y: offset[1], z: offset[2] },
    rotation: identity(),
  }).position;
  const end0: IAutoMovieVector3 = swept.second.at.position;

  // 3. Collect all moving axes across both sides and locate their unique common center O.
  interface IMovingAxis {
    readonly linkOrigin: IAutoMovieVector3;
    readonly shift: IAutoMovieVector3;
    readonly turn: IAutoMovieVector3;
    readonly mag: number;
    readonly unit: IAutoMovieVector3;
    readonly point: IAutoMovieVector3;
  }
  const movingAxes: IMovingAxis[] = [];
  const collectMoving = (side: readonly ISweptRing.IJoint[], linkOrigin: IAutoMovieVector3): boolean => {
    for (const joint of side) {
      const isOpen: boolean = open.includes(joint.coordinate);
      if (!isOpen && coordinates[joint.coordinate] === null) continue;
      const mag: number = length(joint.turn);
      if (mag <= FLATNESS) return false;
      const unit: IAutoMovieVector3 = scale(joint.turn, 1 / mag);
      // Closest point on the axis line to linkOrigin: q = linkOrigin + (ω × v) / |ω|^2.
      const point: IAutoMovieVector3 = add(linkOrigin, scale(cross(joint.turn, joint.shift), 1 / (mag * mag)));
      movingAxes.push({ linkOrigin, shift: joint.shift, turn: joint.turn, mag, unit, point });
    }
    return true;
  };
  if (!collectMoving(swept.side0, swept.first.link) || !collectMoving(swept.side1, swept.second.link))
    return null;

  let bestI: number = -1;
  let bestJ: number = -1;
  let bestSin2: number = 0;
  for (let i: number = 0; i < movingAxes.length; ++i) {
    for (let j: number = i + 1; j < movingAxes.length; ++j) {
      const cx: IAutoMovieVector3 = cross(movingAxes[i]!.unit, movingAxes[j]!.unit);
      const s2: number = dot(cx, cx);
      if (s2 > bestSin2) {
        bestSin2 = s2;
        bestI = i;
        bestJ = j;
      }
    }
  }
  if (bestI < 0 || bestSin2 <= FLATNESS * FLATNESS) return null;

  const axI: IMovingAxis = movingAxes[bestI]!;
  const axJ: IMovingAxis = movingAxes[bestJ]!;
  const dIJ: IAutoMovieVector3 = subtract(axJ.point, axI.point);
  const cIJ: number = dot(axI.unit, axJ.unit);
  const duI: number = dot(dIJ, axI.unit);
  const duJ: number = dot(dIJ, axJ.unit);
  const sLine: number = (duI - cIJ * duJ) / bestSin2;
  const tLine: number = (cIJ * duI - duJ) / bestSin2;
  const pI: IAutoMovieVector3 = add(axI.point, scale(axI.unit, sLine));
  const pJ: IAutoMovieVector3 = add(axJ.point, scale(axJ.unit, tLine));
  const originO: IAutoMovieVector3 = scale(add(pI, pJ), 0.5);

  // Verify every moving axis passes through O via exact twist v = ω × (linkOrigin - O).
  for (const ax of movingAxes) {
    const relOrigin: IAutoMovieVector3 = subtract(ax.linkOrigin, originO);
    const expectedShift: IAutoMovieVector3 = cross(ax.turn, relOrigin);
    const refLen: number = Math.max(1, length(relOrigin));
    if (length(subtract(ax.shift, expectedShift)) > FLATNESS * ax.mag * refLen)
      return null;
  }

  // 4. Verify equal nonzero site radii R about O, initial closure, nonzero transverse levers, and branch sign.
  const vecA0: IAutoMovieVector3 = subtract(goal0, originO);
  const vecB0: IAutoMovieVector3 = subtract(end0, originO);
  const radA: number = length(vecA0);
  const radB: number = length(vecB0);
  if (radA <= FLATNESS || radB <= FLATNESS) return null;
  // Squaring a coordinate can overflow, and two such radii compare as equal.
  if (Math.max(radA, radB) === Infinity ||
    Math.abs(radA - radB) > FLATNESS * Math.max(radA, radB)) return null;
  const radius: number = 0.5 * (radA + radB);
  const startGap: number = length(subtract(goal0, end0));
  if (startGap > Math.max(1e-6 * radius, 0.5 * RIG_SHARE * near.distance))
    return null;

  const wA0: IAutoMovieVector3 = scale(vecA0, 1 / radA);
  const wB0: IAutoMovieVector3 = scale(vecB0, 1 / radB);
  const wMid: IAutoMovieVector3 = add(wA0, wB0);
  const wMidLen: number = length(wMid);
  if (wMidLen <= FLATNESS) return null;
  const wStart: IAutoMovieVector3 = scale(wMid, 1 / wMidLen);

  const buildSide = (
    raw: readonly ISweptRing.IJoint[],
    openIndex: number,
    wTip0: IAutoMovieVector3,
  ): ISphericalSide | null => {
    const upstream: ISphericalJoint[] = [];
    const downstream: ISphericalJoint[] = [];
    let openJoint: ISphericalOpenJoint | null = null;
    for (let i: number = 0; i < raw.length; ++i) {
      const joint: ISweptRing.IJoint = raw[i]!;
      const isOpen: boolean = i === openIndex;
      if (!isOpen && coordinates[joint.coordinate] === null) continue;
      const mag: number = length(joint.turn);
      const unit: IAutoMovieVector3 = scale(joint.turn, 1 / mag);
      const stillValue: number = still[joint.coordinate]!;
      if (isOpen) {
        const meta = rig.coordinates[joint.coordinate]!;
        if (stillValue < meta.least - 1e-9 || stillValue > meta.most + 1e-9) return null;
        openJoint = {
          coordinate: joint.coordinate,
          stillValue,
          unit,
          scale: mag,
          round: (2 * Math.PI) / mag,
          least: meta.least,
          most: meta.most,
        };
      } else if (i < openIndex) {
        upstream.push({ coordinate: joint.coordinate, stillValue, unit, scale: mag });
      } else {
        downstream.push({ coordinate: joint.coordinate, stillValue, unit, scale: mag });
      }
    }
    return openJoint === null ? null : { upstream, open: openJoint, downstream, wTip0 };
  };

  const side0: ISphericalSide | null = buildSide(swept.side0, openIdx0, wA0);
  const side1: ISphericalSide | null = buildSide(swept.side1, openIdx1, wB0);
  if (side0 === null || side1 === null) return null;

  const u0: IAutoMovieVector3 = side0.open.unit;
  const v0: IAutoMovieVector3 = side1.open.unit;
  const rA0: IAutoMovieVector3 = subtract(wA0, scale(u0, dot(u0, wA0)));
  const rB0: IAutoMovieVector3 = subtract(wB0, scale(v0, dot(v0, wB0)));
  if (length(rA0) <= FLATNESS || length(rB0) <= FLATNESS) return null;

  const n0: IAutoMovieVector3 = cross(u0, v0);
  const n0Len: number = length(n0);
  if (n0Len <= FLATNESS) return null;
  const nDotW: number = dot(n0, wStart);
  if (Math.abs(nDotW) <= BRANCH_EPS * n0Len) return null;
  const sigma: -1 | 1 = nDotW > 0 ? 1 : -1;

  const slot0: 0 | 1 = open[0] === side0.open.coordinate ? 0 : 1;
  const slot1: 0 | 1 = slot0 === 0 ? 1 : 0;
  const rounds: readonly [number, number] = slot0 === 0
    ? [side0.open.round, side1.open.round]
    : [side1.open.round, side0.open.round];

  const axisAngle = (axis: IAutoMovieVector3, rad: number): IAutoMovieQuaternion => {
    const half: number = 0.5 * rad;
    const s: number = AutoMovieGeometryMath.sin(half);
    return { x: axis.x * s, y: axis.y * s, z: axis.z * s, w: AutoMovieGeometryMath.cos(half) };
  };

  interface IWalkedSide {
    readonly axis: IAutoMovieVector3;
    readonly wRef: IAutoMovieVector3;
    readonly qUp: IAutoMovieQuaternion;
    readonly omegaUp: IAutoMovieVector3;
    readonly downOmegaPre: IAutoMovieVector3;
  }

  const walkSide = (
    spec: ISphericalSide,
    second: number,
    side: AutoMovieCompilerSide,
  ): IWalkedSide => {
    let qUp: IAutoMovieQuaternion = identity();
    let ox: number = 0;
    let oy: number = 0;
    let oz: number = 0;
    for (let i: number = 0; i < spec.upstream.length; ++i) {
      const joint: ISphericalJoint = spec.upstream[i]!;
      const curve: IAutoMovieStagedCurve = coordinates[joint.coordinate]!;
      const { value, rate }: ICurveKnot = readKnot(curve, second, side);
      const axisNow: IAutoMovieVector3 = i === 0 ? joint.unit : rotateVector(qUp, joint.unit);
      const wRate: number = joint.scale * rate[0]!;
      if (wRate !== 0) {
        ox += wRate * axisNow.x;
        oy += wRate * axisNow.y;
        oz += wRate * axisNow.z;
      }
      const dq: number = value[0]! - joint.stillValue;
      if (dq !== 0) qUp = multiply(qUp, axisAngle(joint.unit, joint.scale * dq));
    }
    const axis: IAutoMovieVector3 = spec.upstream.length === 0
      ? spec.open.unit
      : rotateVector(qUp, spec.open.unit);
    let qDown: IAutoMovieQuaternion = identity();
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    for (let i: number = 0; i < spec.downstream.length; ++i) {
      const joint: ISphericalJoint = spec.downstream[i]!;
      const curve: IAutoMovieStagedCurve = coordinates[joint.coordinate]!;
      const { value, rate }: ICurveKnot = readKnot(curve, second, side);
      const preAxis: IAutoMovieVector3 = i === 0 ? joint.unit : rotateVector(qDown, joint.unit);
      const wRate: number = joint.scale * rate[0]!;
      if (wRate !== 0) {
        dx += wRate * preAxis.x;
        dy += wRate * preAxis.y;
        dz += wRate * preAxis.z;
      }
      const dq: number = value[0]! - joint.stillValue;
      if (dq !== 0) qDown = multiply(qDown, axisAngle(joint.unit, joint.scale * dq));
    }
    const tipAfterDown: IAutoMovieVector3 = spec.downstream.length === 0
      ? spec.wTip0
      : rotateVector(qDown, spec.wTip0);
    const wRef: IAutoMovieVector3 = spec.upstream.length === 0
      ? tipAfterDown
      : rotateVector(qUp, tipAfterDown);
    return {
      axis,
      wRef,
      qUp,
      omegaUp: { x: ox, y: oy, z: oz },
      downOmegaPre: { x: dx, y: dy, z: dz },
    };
  };

  const evaluate = (
    second: number,
    side: AutoMovieCompilerSide,
    anchor: readonly [number, number],
  ): ISphericalState | string => {
    const walked0: IWalkedSide = walkSide(side0, second, side);
    const walked1: IWalkedSide = walkSide(side1, second, side);
    const u: IAutoMovieVector3 = walked0.axis;
    const v: IAutoMovieVector3 = walked1.axis;
    const a: number = dot(u, walked0.wRef);
    const b: number = dot(v, walked1.wRef);
    const c: number = dot(u, v);
    const n: IAutoMovieVector3 = cross(u, v);
    const n2: number = dot(n, n);
    if (n2 <= AXIS_EPS)
      return `The spherical ring axes become parallel at ${second} s.`;

    const alpha: number = (a - c * b) / n2;
    const beta: number = (b - c * a) / n2;
    const p: IAutoMovieVector3 = add(scale(u, alpha), scale(v, beta));
    const disc: number = 1 - dot(p, p);
    if (disc < -DISC_ROUNDING)
      return `The spherical ring cannot be closed at ${second} s.`;
    const h: number = Math.sqrt(Math.max(0, disc));
    const w: IAutoMovieVector3 = add(p, scale(n, (sigma * h) / Math.sqrt(n2)));

    const r0: IAutoMovieVector3 = subtract(walked0.wRef, scale(u, a));
    const q0: IAutoMovieVector3 = subtract(w, scale(u, a));
    const r1: IAutoMovieVector3 = subtract(walked1.wRef, scale(v, b));
    const q1: IAutoMovieVector3 = subtract(w, scale(v, b));
    if (
      dot(r0, r0) <= FLATNESS * FLATNESS ||
      dot(q0, q0) <= FLATNESS * FLATNESS ||
      dot(r1, r1) <= FLATNESS * FLATNESS ||
      dot(q1, q1) <= FLATNESS * FLATNESS
    )
      return `A spherical ring lever vanishes at ${second} s.`;

    const dTheta0: number = AutoMovieGeometryMath.atan2(dot(u, cross(r0, q0)), dot(r0, q0));
    const dTheta1: number = AutoMovieGeometryMath.atan2(dot(v, cross(r1, q1)), dot(r1, q1));
    const qOpen0: IAutoMovieQuaternion = axisAngle(u, dTheta0);
    const qOpen1: IAutoMovieQuaternion = axisAngle(v, dTheta1);
    const wA: IAutoMovieVector3 = rotateVector(qOpen0, walked0.wRef);
    const wB: IAutoMovieVector3 = rotateVector(qOpen1, walked1.wRef);
    const fkGap: number = radius * length(subtract(wA, wB));
    if (fkGap > Math.max(1e-6 * radius, 0.1 * RIG_SHARE * near.distance))
      return `The spherical ring closure residual (${fkGap} m) exceeds tolerance at ${second} s.`;

    const raw0: number = side0.open.stillValue + dTheta0 / side0.open.scale;
    const raw1: number = side1.open.stillValue + dTheta1 / side1.open.scale;
    const anchor0: number = anchor[slot0];
    const anchor1: number = anchor[slot1];
    const val0: number = raw0 + side0.open.round * Math.round((anchor0 - raw0) / side0.open.round);
    const val1: number = raw1 + side1.open.round * Math.round((anchor1 - raw1) / side1.open.round);
    if (
      val0 < side0.open.least - 1e-9 || val0 > side0.open.most + 1e-9 ||
      val1 < side1.open.least - 1e-9 || val1 > side1.open.most + 1e-9
    )
      return `The spherical ring leaves its coordinate limits at ${second} s.`;

    // Exact sided velocity solve: A * q'0 + B * q'1 = v1_known - v0_known in tangent plane of w.
    const pRel: IAutoMovieVector3 = scale(w, radius);
    const omegaKnown = (walked: IWalkedSide, qOpen: IAutoMovieQuaternion, hasDown: boolean): IAutoMovieVector3 => {
      if (!hasDown) return walked.omegaUp;
      const downWorld: IAutoMovieVector3 = rotateVector(qOpen, rotateVector(walked.qUp, walked.downOmegaPre));
      return add(walked.omegaUp, downWorld);
    };
    const v0Known: IAutoMovieVector3 = cross(omegaKnown(walked0, qOpen0, side0.downstream.length > 0), pRel);
    const v1Known: IAutoMovieVector3 = cross(omegaKnown(walked1, qOpen1, side1.downstream.length > 0), pRel);
    const rhs: IAutoMovieVector3 = subtract(v1Known, v0Known);
    const colA: IAutoMovieVector3 = scale(cross(u, pRel), side0.open.scale);
    const colB: IAutoMovieVector3 = scale(cross(v, pRel), -side1.open.scale);
    const normA: number = length(colA);
    const normB: number = length(colB);
    const normRhs: number = length(rhs);
    const det: number = dot(w, cross(colA, colB));
    if (
      normA <= FLATNESS * radius * side0.open.scale ||
      normB <= FLATNESS * radius * side1.open.scale ||
      Math.abs(det) <= DET_EPS * normA * normB
    )
      return `The spherical ring lies near tangency at ${second} s, where its rates are singular.`;

    const rate0: number = normRhs === 0 ? 0 : dot(w, cross(rhs, colB)) / det;
    const rate1: number = normRhs === 0 ? 0 : dot(w, cross(colA, rhs)) / det;
    const rateRes: IAutoMovieVector3 = subtract(add(scale(colA, rate0), scale(colB, rate1)), rhs);
    const rateScale: number = Math.max(1, normRhs, normA * Math.abs(rate0), normB * Math.abs(rate1));
    // Dividing by a small determinant can overflow, and the residual with it.
    if (rateScale === Infinity || length(rateRes) > 1e-9 * rateScale)
      return `The spherical ring rate residual exceeds tolerance at ${second} s.`;

    return slot0 === 0
      ? { values: [val0, val1], rates: [rate0, rate1], levers: [normA, normB], whole: Math.abs(det) }
      : { values: [val1, val0], rates: [rate1, rate0], levers: [normB, normA], whole: Math.abs(det) };
  };

  return {
    rounds,
    chain: {
      radius,
      sides: [side0, side1].map(({ upstream, open: own, downstream }) =>
        [...upstream, own, ...downstream].map((joint: ISphericalJoint): IRingChain.IJoint => ({
          coordinate: joint.coordinate,
          still: joint.stillValue,
          turn: joint.scale,
          slide: 0,
          reach: 0,
        }))),
    },
    budget: (RIG_SHARE * near.distance) / Math.SQRT2,
    evaluate,
  };
}
