import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { readNormalizedQuaternion } from "../../math/internal/readNormalizedQuaternion";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import { clampKeepsJointReading } from "./clampKeepsJointReading";
import { pairJointProjection } from "./pairJointProjection";
import { readClinicalAxisAngle } from "./readClinicalAxisAngle";
import { readJointProjectionClamp } from "./readJointProjectionClamp";

/*
 * Project one target by refining a clinical coordinate at a time, for a
 * domain the analytic box ranking does not cover: at most four sweeps, none
 * after a sweep that moves nothing. The target is known only when it is asked
 * for, so the whole solve is this one call.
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
export function solveJointByCoordinateSweep(
  input: ICoordinateSweepInput,
): IJointProjectionEvaluation {
  if (clampKeepsJointReading(input.frame, input.reference, input.raw))
    return pairJointProjection(
      input.basis,
      input.frame,
      input.reference,
      input.requested,
    );
  let effector: IComposed | null = null;
  for (let pass: number = 0; pass < 4; pass++) {
    // A sweep that moves nothing leaves every later sweep the same lines to
    // read, with the same answers.
    let moved: boolean = false;
    for (const axis of AXES) {
      const held: IAutoMovieJointPose = effector?.joint ?? input.reference;
      const range: [number, number] | null = span(input, held, axis);
      if (range === null) continue;
      const candidate: IComposed =
        lined(input, held, axis, range[0], range[1]) ??
        searched(input, held, axis, range[0], range[1]);
      const kept: IComposed = effector ?? composed(input, held);
      moved ||= candidate.error < kept.error;
      effector = candidate.error < kept.error ? candidate : kept;
    }
    if (!moved) break;
  }
  return pairJointProjection(
    input.basis,
    input.frame,
    effector?.joint ?? input.reference,
    input.requested,
    effector?.quaternion,
  );
}

/*
 * One query's fixed inputs.
 */
interface ICoordinateSweepInput {
  /*
   * The projector's props; their clamp is read live at each call.
   */
  props: IJointProjectionClamp["props"];

  /*
   * The joint's orthonormal clinical basis.
   */
  basis: IAutoMovieJointAxes;

  /*
   * The authored joint rest frame, when available.
   */
  frame: IAutoMovieRestFrame | undefined;

  /*
   * The projector's composer on that basis and frame, held for every query.
   */
  compose: AutoMovieEngineKinematicsJointRotation.IComposer;

  /*
   * The normalized local target.
   */
  local: IAutoMovieQuaternion;

  /*
   * The target's own clinical reading.
   */
  raw: IAutoMovieJointPose;

  /*
   * That reading clamped, the search's start and every tie's keeper.
   */
  reference: IAutoMovieJointPose;

  /*
   * The query's clamp state.
   */
  clamp: IJointProjectionClamp;

  /*
   * Whether the caller asked for the raw composition too.
   */
  requested: boolean;
}

/*
 * One admitted joint with its composition and its error.
 */
interface IComposed {
  /*
   * Exact clinical coordinates from this query.
   */
  joint: IAutoMovieJointPose;

  /*
   * Original joint composition, with its multiplication order unchanged.
   */
  quaternion: IAutoMovieQuaternion;

  /*
   * One minus the absolute normalized dot with the target.
   */
  error: number;
}

/*
 * Fixed coordinate order used for stable reference and tie bookkeeping.
 */
const AXES: readonly AutoMovieClinicalAxis[] = ["flexion", "abduction", "twist"];

/*
 * The golden-section ratio.
 */
const RATIO: number = (Math.sqrt(5) - 1) / 2;

/*
 * The held joint with one coordinate moved, admitted through the live clamp.
 */
function at(
  input: ICoordinateSweepInput,
  held: IAutoMovieJointPose,
  axis: AutoMovieClinicalAxis,
  value: number,
): IAutoMovieJointPose {
  return readJointProjectionClamp(input.clamp, input.props.clamp, {
    ...held,
    [axis]: value,
  });
}

/*
 * A joint composed and scored against the target.
 */
function composed(
  input: ICoordinateSweepInput,
  joint: IAutoMovieJointPose,
): IComposed {
  const quaternion: IAutoMovieQuaternion = input.compose(joint);
  return {
    joint,
    quaternion,
    error: readNormalizedQuaternion(quaternion, unsignedMiss, input.local),
  };
}

/*
 * The coordinate's admitted span, clamped to a half turn either way; null
 * where the clamp holds it.
 */
function span(
  input: ICoordinateSweepInput,
  held: IAutoMovieJointPose,
  axis: AutoMovieClinicalAxis,
): [number, number] | null {
  const low: number | null = input.props.clamp({ ...held, [axis]: -1e6 })[axis];
  const high: number | null = input.props.clamp({ ...held, [axis]: 1e6 })[axis];
  return low === null || high === null || high - low <= 1e-9
    ? null
    : [Math.max(low, -180), Math.min(high, 180)];
}

/*
 * The line's least-error joint read at its sinusoid's stationary values and
 * the span's ends; null where the clamp moves a candidate off the line.
 */
function lined(
  input: ICoordinateSweepInput,
  held: IAutoMovieJointPose,
  axis: AutoMovieClinicalAxis,
  lo: number,
  hi: number,
): IComposed | null {
  const { compose, frame, local }: ICoordinateSweepInput = input;
  const zero: number = readClinicalAxisAngle(frame, axis, 0);
  const half: number = readClinicalAxisAngle(frame, axis, 180);
  const a: number = readNormalizedQuaternion(
    compose({ ...held, [axis]: zero }),
    signedDot,
    local,
  );
  const b: number = readNormalizedQuaternion(
    compose({ ...held, [axis]: half }),
    signedDot,
    local,
  );
  const values: number[] = [];
  if (a !== 0 || b !== 0) {
    // The clinical reading of the stationary rig angle, and its aliases a
    // full turn apart inside the span, the nearest the held value first.
    const peak: number = readClinicalAxisAngle(
      frame,
      axis,
      (2 * Math.atan2(b, a) * 180) / Math.PI,
    );
    const current: number = held[axis] ?? zero;
    const nearest: number = peak + 360 * Math.round((current - peak) / 360);
    for (const value of [nearest, nearest - 360, nearest + 360])
      if (value >= lo && value <= hi) values.push(value);
  }
  values.push(lo, hi);
  let best: IComposed | null = null;
  for (const value of values) {
    const joint: IAutoMovieJointPose = at(input, held, axis, value);
    for (const other of AXES)
      if (!Object.is(joint[other], other === axis ? value : held[other]))
        return null;
    const reached: IComposed = composed(input, joint);
    if (reached.error < (best?.error ?? Infinity)) best = reached;
  }
  return best;
}

/*
 * The line's joint after forty golden-section steps of its span.
 */
function searched(
  input: ICoordinateSweepInput,
  held: IAutoMovieJointPose,
  axis: AutoMovieClinicalAxis,
  low: number,
  high: number,
): IComposed {
  let lo: number = low;
  let hi: number = high;
  let c: number = hi - RATIO * (hi - lo);
  let d: number = lo + RATIO * (hi - lo);
  let fc: number = composed(input, at(input, held, axis, c)).error;
  let fd: number = composed(input, at(input, held, axis, d)).error;
  for (let i: number = 0; i < 40; i++) {
    if (fc <= fd) {
      hi = d;
      d = c;
      fd = fc;
      c = hi - RATIO * (hi - lo);
      fc = composed(input, at(input, held, axis, c)).error;
    } else {
      lo = c;
      c = d;
      fc = fd;
      d = lo + RATIO * (hi - lo);
      fd = composed(input, at(input, held, axis, d)).error;
    }
  }
  return composed(input, at(input, held, axis, (lo + hi) / 2));
}

/*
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

/*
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
