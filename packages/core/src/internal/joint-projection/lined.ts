import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { readNormalizedQuaternion } from "../../internal/rotation/readNormalizedQuaternion";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";
import type { IComposed } from "./IComposed";
import { signedDot } from "./signedDot";

/*
 * The line's least-error joint read at its sinusoid's stationary values and
 * the span's ends; null where the clamp moves a candidate off the line.
 */
export function lined(
  axis: IPrepareClinicalAxisClinicalAxis,
  compose: IJointComposer,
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
    const nearest: number = nearestCycle(peak, current, 360);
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
