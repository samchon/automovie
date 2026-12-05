import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { readNormalizedQuaternion } from "../../internal/rotation/readNormalizedQuaternion";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import { prepareClampKeepsJointReading } from "./prepareClampKeepsJointReading";
import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import { preparePairJointProjection } from "./preparePairJointProjection";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";

/**
 * A reader that projects one target by refining a clinical coordinate at a time, for a
 * domain the analytic box ranking does not cover: at most four sweeps, none
 * after a sweep that moves nothing.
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
  const prepareComposed: (
    local: IAutoMovieQuaternion,
  ) => (joint: IAutoMovieJointPose) => IComposed = prepareComposition(compose);
  const lines: readonly ((
    query: ICoordinateSweepQuery,
  ) => (held: IAutoMovieJointPose) => IComposed | null)[] = [
    prepareClinicalAxis(frame, "flexion"),
    prepareClinicalAxis(frame, "abduction"),
    prepareClinicalAxis(frame, "twist"),
  ].map(
    (
      axis: IPrepareClinicalAxisClinicalAxis,
    ): ((
      query: ICoordinateSweepQuery,
    ) => (held: IAutoMovieJointPose) => IComposed | null) =>
      prepareLine(axis, compose),
  );
  return ({
    local,
    raw,
    clamp,
    requested,
  }: ICoordinateSweepInput): IJointProjectionEvaluation => {
    const reference: IAutoMovieJointPose = clamp.reference;
    if (keeps(reference, raw)) return pair(reference, requested);
    const composed: (joint: IAutoMovieJointPose) => IComposed =
      prepareComposed(local);
    const query: ICoordinateSweepQuery = { local, clamp, composed };
    const read: readonly ((held: IAutoMovieJointPose) => IComposed | null)[] =
      lines.map(
        (
          line: (
            query: ICoordinateSweepQuery,
          ) => (held: IAutoMovieJointPose) => IComposed | null,
        ): ((held: IAutoMovieJointPose) => IComposed | null) => line(query),
      );
    let effector: IComposed | null = null;
    for (let pass: number = 0; pass < 4; pass++) {
      // A sweep that moves nothing leaves every later sweep the same lines to
      // read, with the same answers.
      let moved: boolean = false;
      for (const line of read) {
        const held: IAutoMovieJointPose = effector?.joint ?? reference;
        const candidate: IComposed | null = line(held);
        if (candidate === null) continue;
        const kept: IComposed = effector ?? composed(held);
        moved ||= candidate.error < kept.error;
        effector = candidate.error < kept.error ? candidate : kept;
      }
      if (!moved) break;
    }
    return pair(effector?.joint ?? reference, requested, effector?.quaternion);
  };
}

/**
 * What every query of one projector shares.
 */
interface ICoordinateSweepFixed {
  /**
   * The authored joint rest frame, when available.
   */
  frame: IAutoMovieRestFrame | undefined;

  /**
   * The projector's composer on the joint's basis and that frame.
   */
  compose: AutoMovieEngineKinematicsJointRotation.IComposer;
}

/**
 * One query.
 */
interface ICoordinateSweepInput {
  /**
   * The normalized local target.
   */
  local: IAutoMovieQuaternion;

  /**
   * The target's own clinical reading.
   */
  raw: IAutoMovieJointPose;

  /**
   * The query's clamp state, whose reference is the search's start and every
   * tie's keeper.
   */
  clamp: IJointProjectionClamp;

  /**
   * Whether the caller asked for the raw composition too.
   */
  requested: boolean;
}

/**
 * What one query's lines read.
 */
interface ICoordinateSweepQuery {
  local: IAutoMovieQuaternion;
  clamp: IJointProjectionClamp;
  composed: (joint: IAutoMovieJointPose) => IComposed;
}

/**
 * One admitted joint with its composition and its error.
 */
interface IComposed {
  /**
   * Exact clinical coordinates from this query.
   */
  joint: IAutoMovieJointPose;

  /**
   * Original joint composition, with its multiplication order unchanged.
   */
  quaternion: IAutoMovieQuaternion;

  /**
   * One minus the absolute normalized dot with the target.
   */
  error: number;
}

/**
 * The golden-section ratio.
 */
const RATIO: number = (Math.sqrt(5) - 1) / 2;

/**
 * A reader of a joint composed and scored against the target.
 */
function prepareComposition(
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
): (
  local: IAutoMovieQuaternion,
) => (joint: IAutoMovieJointPose) => IComposed {
  return (
    local: IAutoMovieQuaternion,
  ): ((joint: IAutoMovieJointPose) => IComposed) =>
    (joint: IAutoMovieJointPose): IComposed => {
      const quaternion: IAutoMovieQuaternion = compose(joint);
      return {
        joint,
        quaternion,
        error: readNormalizedQuaternion(quaternion, unsignedMiss, local),
      };
    };
}

/**
 * A reader of one coordinate's least-error joint by the held joint, null where
 * the clamp holds the coordinate.
 */
function prepareLine(
  axis: IPrepareClinicalAxisClinicalAxis,
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
): (
  query: ICoordinateSweepQuery,
) => (held: IAutoMovieJointPose) => IComposed | null {
  return ({
    local,
    clamp,
    composed,
  }: ICoordinateSweepQuery): ((
    held: IAutoMovieJointPose,
  ) => IComposed | null) => {
    const span: (held: IAutoMovieJointPose) => [number, number] | null =
      prepareSpan(axis, clamp);
    return (held: IAutoMovieJointPose): IComposed | null => {
      const range: [number, number] | null = span(held);
      if (range === null) return null;
      // The held joint with the coordinate moved, admitted through the live clamp.
      const admit = (value: number): IAutoMovieJointPose =>
        clamp.admit(clamp.props.clamp, axis.moved(held, value));
      return (
        lined(axis, compose, local, held, range, admit, composed) ??
        searched(range, (value: number): IComposed => composed(admit(value)))
      );
    };
  };
}

/**
 * A reader of the coordinate's admitted span, clamped to a half turn either
 * way; null where the clamp holds it.
 */
function prepareSpan(
  { read, moved }: IPrepareClinicalAxisClinicalAxis,
  { props }: IJointProjectionClamp,
): (held: IAutoMovieJointPose) => [number, number] | null {
  return (held: IAutoMovieJointPose): [number, number] | null => {
    const low: number | null = read(props.clamp(moved(held, -1e6)));
    const high: number | null = read(props.clamp(moved(held, 1e6)));
    return low === null || high === null || high - low <= 1e-9
      ? null
      : [Math.max(low, -180), Math.min(high, 180)];
  };
}

/**
 * The line's least-error joint read at its sinusoid's stationary values and
 * the span's ends; null where the clamp moves a candidate off the line.
 */
function lined(
  axis: IPrepareClinicalAxisClinicalAxis,
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
  local: IAutoMovieQuaternion,
  held: IAutoMovieJointPose,
  [lo, hi]: [number, number],
  admit: (value: number) => IAutoMovieJointPose,
  composed: (joint: IAutoMovieJointPose) => IComposed,
): IComposed | null {
  const a: number = readNormalizedQuaternion(
    compose(axis.moved(held, axis.zero)),
    signedDot,
    local,
  );
  const b: number = readNormalizedQuaternion(
    compose(axis.moved(held, axis.half)),
    signedDot,
    local,
  );
  const values: number[] = [];
  if (a !== 0 || b !== 0) {
    // The clinical reading of the stationary rig angle, and its aliases a
    // full turn apart inside the span, the nearest the held value first.
    const peak: number = axis.clinical((2 * Math.atan2(b, a) * 180) / Math.PI);
    const current: number = axis.read(held) ?? axis.zero;
    const nearest: number = peak + 360 * Math.round((current - peak) / 360);
    for (const value of [nearest, nearest - 360, nearest + 360])
      if (value >= lo && value <= hi) values.push(value);
  }
  values.push(lo, hi);
  let best: IComposed | null = null;
  for (const value of values) {
    const joint: IAutoMovieJointPose = admit(value);
    const asked: IAutoMovieJointPose = axis.moved(held, value);
    if (
      !Object.is(joint.flexion, asked.flexion) ||
      !Object.is(joint.abduction, asked.abduction) ||
      !Object.is(joint.twist, asked.twist)
    )
      return null;
    const reached: IComposed = composed(joint);
    if (reached.error < (best?.error ?? Infinity)) best = reached;
  }
  return best;
}

/**
 * The line's joint after forty golden-section steps of its span.
 */
function searched(
  [low, high]: [number, number],
  at: (value: number) => IComposed,
): IComposed {
  let lo: number = low;
  let hi: number = high;
  let c: number = hi - RATIO * (hi - lo);
  let d: number = lo + RATIO * (hi - lo);
  let fc: number = at(c).error;
  let fd: number = at(d).error;
  for (let i: number = 0; i < 40; i++) {
    if (fc <= fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - RATIO * (hi - lo);
      fc = at(c).error;
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + RATIO * (hi - lo);
      fd = at(d).error;
    }
  }
  return at((lo + hi) / 2);
}

/**
 * One minus the absolute normalized dot with the target.
 */
function unsignedMiss(
  x: number,
  y: number,
  z: number,
  w: number,
  _raw: IAutoMovieQuaternion,
  local: IAutoMovieQuaternion,
): number {
  return 1 - Math.abs(x * local.x + y * local.y + z * local.z + w * local.w);
}

/**
 * The signed normalized dot with the target.
 */
function signedDot(
  x: number,
  y: number,
  z: number,
  w: number,
  _raw: IAutoMovieQuaternion,
  local: IAutoMovieQuaternion,
): number {
  return x * local.x + y * local.y + z * local.z + w * local.w;
}
