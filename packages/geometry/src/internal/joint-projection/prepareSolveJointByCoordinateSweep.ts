import { borrowClampJoint } from "../joint-rom/borrowClampJoint";
import { AutoMovieGeometryRotationOperations } from "../../operations/AutoMovieGeometryRotationOperations";
import { AutoMovieGeometryScalarArithmeticOperations } from "../../operations/AutoMovieGeometryScalarArithmeticOperations";
import type {
  IAutoMovieAxisFrame,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IComposed } from "./IComposed";
import type { ICoordinateSweepFixed } from "./ICoordinateSweepFixed";
import type { ICoordinateSweepInput } from "./ICoordinateSweepInput";
import type { IJointClamp } from "./IJointClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import { RATIO } from "./RATIO";
import { prepareClampKeepsJointReading } from "./prepareClampKeepsJointReading";
import { preparePairJointProjection } from "./preparePairJointProjection";

const ORDINARY_QUATERNION_SQUARED_MAX = AutoMovieGeometryRotationOperations.ORDINARY_QUATERNION_SQUARED_MAX;
const ORDINARY_QUATERNION_SQUARED_MIN = AutoMovieGeometryRotationOperations.ORDINARY_QUATERNION_SQUARED_MIN;
const quaternionNormalizationDivisor = AutoMovieGeometryRotationOperations.quaternionNormalizationDivisor;
const nearestCycle = AutoMovieGeometryScalarArithmeticOperations.nearestCycle;

/**
 * A reader that projects one target by refining a clinical coordinate at a time, for a
 * domain the analytic box ranking does not cover, until a sweep moves nothing.
 * Only a lower error moves a coordinate, so the sweeps end by themselves.
 *
 * Along one clinical coordinate, the others held, the composition is a
 * product of axis rotations of which one turns, so its signed dot with the
 * target is `A cos(r / 2) + B sin(r / 2)` in that coordinate's rig angle `r`:
 * `A` is the dot at a rig angle of 0 and `B` at half a turn. Its size is
 * greatest where `r / 2 = atan2(B, A)`, half a turn of `r / 2` apart, and the
 * error has no other minimum between the span's ends. Where the clamp leaves
 * the line's candidates as asked (a box's own coordinates), the line's least
 * error is at a stationary value inside the span or at one of its ends, read
 * with no search. A clamp that moves a candidate off the line (a coupled gate,
 * a foreign callback) composes something else there, and that line keeps its
 * forty-step golden-section search, a bounded local search with no
 * global-optimum guarantee.
 */
export function prepareSolveJointByCoordinateSweep({
  frame,
  compose,
  composeInto,
}: ICoordinateSweepFixed): (
  input: ICoordinateSweepInput,
) => IJointProjectionEvaluation {
  const keeps: (
    shown: IAutoMovieJointPose,
    raw: IAutoMovieJointPose,
  ) => boolean = prepareClampKeepsJointReading(frame);
  const pair: (
    joint: IAutoMovieJointPose,
    requested: boolean,
    quaternion?: IAutoMovieQuaternion,
  ) => IJointProjectionEvaluation = preparePairJointProjection(compose);
  const axes: readonly ISweepAxis[] = [
    makeSweepAxis(0, frame?.flexion),
    makeSweepAxis(1, frame?.abduction),
    makeSweepAxis(2, frame?.twist),
  ];
  const qBuf: Float64Array = new Float64Array(4);
  const probePose: IAutoMovieJointPose = {
    bone: "hips",
    flexion: null,
    abduction: null,
    twist: null,
  };
  const linedValues: Float64Array = new Float64Array(5);

  function composeFull(
    joint: IAutoMovieJointPose,
    lx: number,
    ly: number,
    lz: number,
    lw: number,
  ): IComposed {
    let q: IAutoMovieQuaternion;
    if (composeInto !== undefined) {
      composeInto(qBuf, 0, joint.flexion, joint.abduction, joint.twist);
      q = { x: qBuf[0]!, y: qBuf[1]!, z: qBuf[2]!, w: qBuf[3]! };
    } else {
      q = compose(joint);
    }
    return {
      joint,
      quaternion: q,
      error: 1 - Math.abs(normalizedDot(q.x, q.y, q.z, q.w, lx, ly, lz, lw)),
    };
  }

  function composeDot(
    f: number | null,
    a: number | null,
    t: number | null,
    lx: number,
    ly: number,
    lz: number,
    lw: number,
  ): number {
    if (composeInto !== undefined) {
      composeInto(qBuf, 0, f, a, t);
      return normalizedDot(
        qBuf[0]!,
        qBuf[1]!,
        qBuf[2]!,
        qBuf[3]!,
        lx,
        ly,
        lz,
        lw,
      );
    }
    const q: IAutoMovieQuaternion = compose({
      flexion: f,
      abduction: a,
      twist: t,
    });
    return normalizedDot(q.x, q.y, q.z, q.w, lx, ly, lz, lw);
  }

  return ({
    local,
    raw,
    clamp,
    requested,
  }: ICoordinateSweepInput): IJointProjectionEvaluation => {
    const reference: IAutoMovieJointPose = clamp.reference;
    if (keeps(reference, raw)) return pair(reference, requested);
    const lx: number = local.x;
    const ly: number = local.y;
    const lz: number = local.z;
    const lw: number = local.w;

    // Track per-axis skipped states for stateless native clamps.
    let skip0: IAutoMovieJointPose | undefined;
    let skip1: IAutoMovieJointPose | undefined;
    let skip2: IAutoMovieJointPose | undefined;
    let cachedClamp: IJointClamp | undefined;
    let cachedNative: boolean = false;

    function checkNative(liveClamp: IJointClamp): boolean {
      if (liveClamp === cachedClamp) return cachedNative;
      cachedClamp = liveClamp;
      cachedNative =
        liveClamp === clamp.initial
          ? clamp.nativeInitial
          : borrowClampJoint(liveClamp) !== undefined;
      return cachedNative;
    }

    let effector: IComposed | null = null;
    for (;;) {
      // A sweep that moves nothing leaves every later sweep the same lines to
      // read, with the same answers.
      let moved: boolean = false;
      for (let axisIndex: number = 0; axisIndex < 3; ++axisIndex) {
        const axis: ISweepAxis = axes[axisIndex]!;
        const slot: 0 | 1 | 2 = axis.slot;
        const held: IAutoMovieJointPose = effector?.joint ?? reference;
        const skipPose: IAutoMovieJointPose | undefined =
          axisIndex === 0 ? skip0 : axisIndex === 1 ? skip1 : skip2;
        if (skipPose === held) {
          const checkClamp: IJointClamp = clamp.props.clamp;
          if (checkNative(checkClamp)) continue;
        }

        // Compute the coordinate's admitted span, clamped to [-180, 180].
        const spanClampLow: IJointClamp = clamp.props.clamp;
        const spanNativeLow: boolean = checkNative(spanClampLow);
        let lowPose: IAutoMovieJointPose;
        if (spanNativeLow) {
          probePose.bone = held.bone;
          probePose.flexion = slot === 0 ? -1e6 : held.flexion;
          probePose.abduction = slot === 1 ? -1e6 : held.abduction;
          probePose.twist = slot === 2 ? -1e6 : held.twist;
          lowPose = spanClampLow(probePose);
        } else {
          lowPose = Reflect.apply(spanClampLow, clamp.props, [
            movedPose(slot, held, -1e6),
          ]);
        }
        const lowRaw: number | null = readSlot(slot, lowPose);

        const spanClampHigh: IJointClamp = clamp.props.clamp;
        const spanNativeHigh: boolean = checkNative(spanClampHigh);
        let highPose: IAutoMovieJointPose;
        if (spanNativeHigh) {
          probePose.bone = held.bone;
          probePose.flexion = slot === 0 ? 1e6 : held.flexion;
          probePose.abduction = slot === 1 ? 1e6 : held.abduction;
          probePose.twist = slot === 2 ? 1e6 : held.twist;
          highPose = spanClampHigh(probePose);
        } else {
          highPose = Reflect.apply(spanClampHigh, clamp.props, [
            movedPose(slot, held, 1e6),
          ]);
        }
        const highRaw: number | null = readSlot(slot, highPose);

        if (lowRaw === null || highRaw === null || highRaw - lowRaw <= 1e-9) {
          if (spanNativeLow && spanNativeHigh && spanClampLow === spanClampHigh) {
            if (axisIndex === 0) skip0 = held;
            else if (axisIndex === 1) skip1 = held;
            else skip2 = held;
          }
          continue;
        }

        const spanLo: number = Math.max(lowRaw, -180);
        const spanHi: number = Math.min(highRaw, 180);

        // Analytic sinusoid check along the line.
        const a: number = composeDot(
          slot === 0 ? axis.zero : held.flexion,
          slot === 1 ? axis.zero : held.abduction,
          slot === 2 ? axis.zero : held.twist,
          lx,
          ly,
          lz,
          lw,
        );
        const b: number = composeDot(
          slot === 0 ? axis.half : held.flexion,
          slot === 1 ? axis.half : held.abduction,
          slot === 2 ? axis.half : held.twist,
          lx,
          ly,
          lz,
          lw,
        );
        let valCount: number = 0;
        if (a !== 0 || b !== 0) {
          const rigPeak: number = (2 * Math.atan2(b, a) * 180) / Math.PI;
          const peak: number = axis.hasFrame
            ? axis.sign * rigPeak + axis.neutral
            : rigPeak;
          const current: number = readSlot(slot, held) ?? axis.zero;
          const nearest: number = nearestCycle(peak, current, 360);
          if (nearest >= spanLo && nearest <= spanHi)
            linedValues[valCount++] = nearest;
          const prevTurn: number = nearest - 360;
          if (prevTurn >= spanLo && prevTurn <= spanHi)
            linedValues[valCount++] = prevTurn;
          const nextTurn: number = nearest + 360;
          if (nextTurn >= spanLo && nextTurn <= spanHi)
            linedValues[valCount++] = nextTurn;
        }
        linedValues[valCount++] = spanLo;
        linedValues[valCount++] = spanHi;

        let candidate: IComposed | null = null;
        let usedSearch: boolean = false;
        let lineOff: boolean = false;
        for (let vi: number = 0; vi < valCount; ++vi) {
          const val: number = linedValues[vi]!;
          const asked: IAutoMovieJointPose = movedPose(slot, held, val);
          const joint: IAutoMovieJointPose = clamp.admit(
            clamp.props.clamp,
            asked,
          );
          if (
            !Object.is(joint.flexion, asked.flexion) ||
            !Object.is(joint.abduction, asked.abduction) ||
            !Object.is(joint.twist, asked.twist)
          ) {
            lineOff = true;
            break;
          }
          const reached: IComposed = composeFull(joint, lx, ly, lz, lw);
          if (candidate === null || reached.error < candidate.error)
            candidate = reached;
        }

        if (lineOff) {
          usedSearch = true;
          let lo: number = spanLo;
          let hi: number = spanHi;
          let c: number = hi - RATIO * (hi - lo);
          let d: number = lo + RATIO * (hi - lo);

          let fc: number;
          {
            const live: IJointClamp = clamp.props.clamp;
            if (checkNative(live)) {
              probePose.bone = held.bone;
              probePose.flexion = slot === 0 ? c : held.flexion;
              probePose.abduction = slot === 1 ? c : held.abduction;
              probePose.twist = slot === 2 ? c : held.twist;
              const adm: IAutoMovieJointPose = live(probePose);
              fc =
                1 -
                Math.abs(
                  composeDot(adm.flexion, adm.abduction, adm.twist, lx, ly, lz, lw),
                );
            } else {
              const adm: IAutoMovieJointPose = clamp.admit(
                live,
                movedPose(slot, held, c),
              );
              fc =
                1 -
                Math.abs(
                  composeDot(adm.flexion, adm.abduction, adm.twist, lx, ly, lz, lw),
                );
            }
          }
          let fd: number;
          {
            const live: IJointClamp = clamp.props.clamp;
            if (checkNative(live)) {
              probePose.bone = held.bone;
              probePose.flexion = slot === 0 ? d : held.flexion;
              probePose.abduction = slot === 1 ? d : held.abduction;
              probePose.twist = slot === 2 ? d : held.twist;
              const adm: IAutoMovieJointPose = live(probePose);
              fd =
                1 -
                Math.abs(
                  composeDot(adm.flexion, adm.abduction, adm.twist, lx, ly, lz, lw),
                );
            } else {
              const adm: IAutoMovieJointPose = clamp.admit(
                live,
                movedPose(slot, held, d),
              );
              fd =
                1 -
                Math.abs(
                  composeDot(adm.flexion, adm.abduction, adm.twist, lx, ly, lz, lw),
                );
            }
          }

          for (let i: number = 0; i < 40; i++) {
            if (fc <= fd) {
              hi = d;
              d = c;
              fd = fc;
              c = hi - RATIO * (hi - lo);
              const live: IJointClamp = clamp.props.clamp;
              if (checkNative(live)) {
                probePose.bone = held.bone;
                probePose.flexion = slot === 0 ? c : held.flexion;
                probePose.abduction = slot === 1 ? c : held.abduction;
                probePose.twist = slot === 2 ? c : held.twist;
                const adm: IAutoMovieJointPose = live(probePose);
                fc =
                  1 -
                  Math.abs(
                    composeDot(
                      adm.flexion,
                      adm.abduction,
                      adm.twist,
                      lx,
                      ly,
                      lz,
                      lw,
                    ),
                  );
              } else {
                const adm: IAutoMovieJointPose = clamp.admit(
                  live,
                  movedPose(slot, held, c),
                );
                fc =
                  1 -
                  Math.abs(
                    composeDot(
                      adm.flexion,
                      adm.abduction,
                      adm.twist,
                      lx,
                      ly,
                      lz,
                      lw,
                    ),
                  );
              }
            } else {
              lo = c;
              c = d;
              fc = fd;
              d = lo + RATIO * (hi - lo);
              const live: IJointClamp = clamp.props.clamp;
              if (checkNative(live)) {
                probePose.bone = held.bone;
                probePose.flexion = slot === 0 ? d : held.flexion;
                probePose.abduction = slot === 1 ? d : held.abduction;
                probePose.twist = slot === 2 ? d : held.twist;
                const adm: IAutoMovieJointPose = live(probePose);
                fd =
                  1 -
                  Math.abs(
                    composeDot(
                      adm.flexion,
                      adm.abduction,
                      adm.twist,
                      lx,
                      ly,
                      lz,
                      lw,
                    ),
                  );
              } else {
                const adm: IAutoMovieJointPose = clamp.admit(
                  live,
                  movedPose(slot, held, d),
                );
                fd =
                  1 -
                  Math.abs(
                    composeDot(
                      adm.flexion,
                      adm.abduction,
                      adm.twist,
                      lx,
                      ly,
                      lz,
                      lw,
                    ),
                  );
              }
            }
          }
          const midJoint: IAutoMovieJointPose = clamp.admit(
            clamp.props.clamp,
            movedPose(slot, held, (lo + hi) / 2),
          );
          candidate = composeFull(midJoint, lx, ly, lz, lw);
        }

        if (candidate === null) continue;
        const kept: IComposed = effector ?? composeFull(held, lx, ly, lz, lw);
        const improved: boolean = candidate.error < kept.error;
        if (improved) {
          moved = true;
          effector = candidate;
          const nextHeld: IAutoMovieJointPose = candidate.joint;
          const keepSelf: boolean =
            usedSearch &&
            spanNativeLow &&
            spanNativeHigh &&
            sameOtherAxes(slot, held, nextHeld);
          skip0 = axisIndex === 0 && keepSelf ? nextHeld : undefined;
          skip1 = axisIndex === 1 && keepSelf ? nextHeld : undefined;
          skip2 = axisIndex === 2 && keepSelf ? nextHeld : undefined;
        } else {
          effector = kept;
          if (spanNativeLow && spanNativeHigh) {
            if (axisIndex === 0) skip0 = held;
            else if (axisIndex === 1) skip1 = held;
            else skip2 = held;
          }
        }
      }
      if (!moved) break;
    }
    return pair(effector?.joint ?? reference, requested, effector?.quaternion);
  };
}

interface ISweepAxis {
  readonly slot: 0 | 1 | 2;
  readonly hasFrame: boolean;
  readonly sign: number;
  readonly neutral: number;
  readonly zero: number;
  readonly half: number;
}

function makeSweepAxis(
  slot: 0 | 1 | 2,
  frame: IAutoMovieAxisFrame | undefined,
): ISweepAxis {
  const hasFrame: boolean = frame !== undefined;
  const sign: number = hasFrame ? frame!.sign : 1;
  const neutral: number = hasFrame ? frame!.neutral : 0;
  return {
    slot,
    hasFrame,
    sign,
    neutral,
    zero: hasFrame ? sign * 0 + neutral : 0,
    half: hasFrame ? sign * 180 + neutral : 180,
  };
}

function normalizedDot(
  x: number,
  y: number,
  z: number,
  w: number,
  lx: number,
  ly: number,
  lz: number,
  lw: number,
): number {
  let a: number = x;
  let b: number = y;
  let c: number = z;
  let d: number = w;
  let squared: number = x * x + y * y + z * z + w * w;
  if (
    squared < ORDINARY_QUATERNION_SQUARED_MIN ||
    squared > ORDINARY_QUATERNION_SQUARED_MAX
  ) {
    const divisor: number = quaternionNormalizationDivisor(x, y, z, w);
    if (divisor !== 1) {
      a = x / divisor;
      b = y / divisor;
      c = z / divisor;
      d = w / divisor;
      squared = a * a + b * b + c * c + d * d;
    }
  }
  const len: number = Math.sqrt(squared);
  if (len === 0) return lw;
  const inv: number = 1 / len;
  return a * inv * lx + b * inv * ly + c * inv * lz + d * inv * lw;
}

function movedPose(
  slot: 0 | 1 | 2,
  held: IAutoMovieJointPose,
  value: number,
): IAutoMovieJointPose {
  if (slot === 0)
    return {
      bone: held.bone,
      flexion: value,
      abduction: held.abduction,
      twist: held.twist,
    };
  if (slot === 1)
    return {
      bone: held.bone,
      flexion: held.flexion,
      abduction: value,
      twist: held.twist,
    };
  return {
    bone: held.bone,
    flexion: held.flexion,
    abduction: held.abduction,
    twist: value,
  };
}

function readSlot(slot: 0 | 1 | 2, joint: IAutoMovieJointPose): number | null {
  return slot === 0
    ? joint.flexion
    : slot === 1
      ? joint.abduction
      : joint.twist;
}

function sameOtherAxes(
  slot: 0 | 1 | 2,
  a: IAutoMovieJointPose,
  b: IAutoMovieJointPose,
): boolean {
  if (a.bone !== b.bone) return false;
  if (slot === 0)
    return Object.is(a.abduction, b.abduction) && Object.is(a.twist, b.twist);
  if (slot === 1)
    return Object.is(a.flexion, b.flexion) && Object.is(a.twist, b.twist);
  return Object.is(a.flexion, b.flexion) && Object.is(a.abduction, b.abduction);
}
