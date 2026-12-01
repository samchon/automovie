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
import { sameJointPose } from "./sameJointPose";

/*
 * Project one target by refining a clinical coordinate at a time, for a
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
export function projectJointByCoordinateSweep(
  input: ICoordinateSweepInput,
): IJointProjectionEvaluation {
  if (clampKeepsJointReading(input.frame, input.reference, input.raw))
    return pairJointProjection(
      input.basis,
      input.frame,
      input.reference,
      input.requested,
    );
  const sweep: ISweep = {
    input,
    effector: input.reference,
    incumbent: undefined,
    last: undefined,
    firstReading: undefined,
    secondReading: undefined,
  };
  for (let pass: number = 0; pass < 4; pass++) {
    // A sweep that moves nothing leaves every later sweep the same lines to
    // read, with the same answers.
    let moved: boolean = false;
    for (const axis of AXES) {
      const range: [number, number] | null = span(sweep, axis);
      if (range === null) continue;
      let [lo, hi]: [number, number] = range;
      let candidate: IAutoMovieJointPose | null = lined(sweep, axis, lo, hi);
      if (candidate === null) {
        let c: number = hi - RATIO * (hi - lo);
        let d: number = lo + RATIO * (hi - lo);
        let fc: number = error(sweep, at(sweep, axis, c));
        let fd: number = error(sweep, at(sweep, axis, d));
        for (let i: number = 0; i < 40; i++) {
          if (fc <= fd) {
            hi = d;
            d = c;
            fd = fc;
            c = hi - RATIO * (hi - lo);
            fc = error(sweep, at(sweep, axis, c));
          } else {
            lo = c;
            c = d;
            fc = fd;
            d = lo + RATIO * (hi - lo);
            fd = error(sweep, at(sweep, axis, d));
          }
        }
        candidate = at(sweep, axis, (lo + hi) / 2);
      }
      const candidateError: number = error(sweep, candidate);
      const candidateReading: IComposed = sweep.last!;
      if (candidateError < error(sweep, sweep.effector)) {
        sweep.effector = candidate;
        sweep.incumbent = candidateReading;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return pairJointProjection(
    input.basis,
    input.frame,
    sweep.effector,
    input.requested,
    sweep.incumbent?.quaternion,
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
 * The search's explicit state: the current effector and the composed
 * readings it keeps. Two readings are reused in turn, so the incumbent and
 * the just-scored candidate both survive a final acceptance comparison.
 */
interface ISweep {
  input: ICoordinateSweepInput;
  effector: IAutoMovieJointPose;
  incumbent: IComposed | undefined;
  last: IComposed | undefined;
  firstReading: IComposed | undefined;
  secondReading: IComposed | undefined;
}

/*
 * One reusable composed reading.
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
 * The candidate with one coordinate moved, admitted through the live clamp.
 */
function at(
  sweep: ISweep,
  axis: AutoMovieClinicalAxis,
  value: number,
): IAutoMovieJointPose {
  return readJointProjectionClamp(sweep.input.clamp, sweep.input.props.clamp, {
    ...sweep.effector,
    [axis]: value,
  });
}

/*
 * A joint's error, reusing the last or the incumbent reading when it is the
 * same joint.
 */
function error(sweep: ISweep, joint: IAutoMovieJointPose): number {
  if (sweep.last !== undefined && sameJointPose(sweep.last.joint, joint))
    return sweep.last.error;
  if (
    sweep.incumbent !== undefined &&
    sameJointPose(sweep.incumbent.joint, joint)
  ) {
    sweep.last = sweep.incumbent;
    return sweep.incumbent.error;
  }
  const quaternion: IAutoMovieQuaternion = sweep.input.compose(joint);
  const value: number = readNormalizedQuaternion(
    quaternion,
    unsignedMiss,
    sweep.input.local,
  );
  const isEffector: boolean = sameJointPose(sweep.effector, joint);

  // Preserve the incumbent, and preserve the just-scored candidate when the
  // first effector score is read for its final acceptance comparison.
  const useSecond: boolean =
    sweep.firstReading !== undefined &&
    (sweep.incumbent === sweep.firstReading ||
      (sweep.incumbent === undefined &&
        isEffector &&
        sweep.last === sweep.firstReading));
  let reading: IComposed | undefined = useSecond
    ? sweep.secondReading
    : sweep.firstReading;
  if (reading === undefined) {
    reading = { joint, quaternion, error: value };
    if (useSecond) sweep.secondReading = reading;
    else sweep.firstReading = reading;
  } else {
    reading.joint = joint;
    reading.quaternion = quaternion;
    reading.error = value;
  }
  sweep.last = reading;
  if (isEffector) sweep.incumbent = reading;
  return value;
}

/*
 * The coordinate's admitted span, clamped to a half turn either way; null
 * where the clamp holds it.
 */
function span(
  sweep: ISweep,
  axis: AutoMovieClinicalAxis,
): [number, number] | null {
  const props: IJointProjectionClamp["props"] = sweep.input.props;
  const low: number | null = props.clamp({ ...sweep.effector, [axis]: -1e6 })[
    axis
  ];
  const high: number | null = props.clamp({ ...sweep.effector, [axis]: 1e6 })[
    axis
  ];
  return low === null || high === null || high - low <= 1e-9
    ? null
    : [Math.max(low, -180), Math.min(high, 180)];
}

/*
 * The line's least-error joint read at its sinusoid's stationary values and
 * the span's ends; null where the clamp moves a candidate off the line.
 */
function lined(
  sweep: ISweep,
  axis: AutoMovieClinicalAxis,
  lo: number,
  hi: number,
): IAutoMovieJointPose | null {
  const { compose, frame, local }: ICoordinateSweepInput = sweep.input;
  const zero: number = readClinicalAxisAngle(frame, axis, 0);
  const half: number = readClinicalAxisAngle(frame, axis, 180);
  const a: number = readNormalizedQuaternion(
    compose({ ...sweep.effector, [axis]: zero }),
    signedDot,
    local,
  );
  const b: number = readNormalizedQuaternion(
    compose({ ...sweep.effector, [axis]: half }),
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
    const held: number = sweep.effector[axis] ?? zero;
    const nearest: number = peak + 360 * Math.round((held - peak) / 360);
    for (const value of [nearest, nearest - 360, nearest + 360])
      if (value >= lo && value <= hi) values.push(value);
  }
  values.push(lo, hi);
  let best: IAutoMovieJointPose | null = null;
  let least: number = Infinity;
  for (const value of values) {
    const joint: IAutoMovieJointPose = at(sweep, axis, value);
    for (const other of AXES)
      if (
        !Object.is(
          joint[other],
          other === axis ? value : sweep.effector[other],
        )
      )
        return null;
    const reached: number = error(sweep, joint);
    if (reached < least) {
      least = reached;
      best = joint;
    }
  }
  return best;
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
