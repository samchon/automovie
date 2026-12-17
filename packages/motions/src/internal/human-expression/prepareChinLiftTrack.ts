import type { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { ANGLES as GESTURE_JOINTS_ANGLES } from "../human-gesture/gesture-joints/ANGLES";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";

/** A chin lift's minimum-jerk head extension over the posture beneath it. */
export function prepareChinLiftTrack(
  phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>,
  extent: number,
): IAutoMovieMotionHumanPreparedJoint | undefined {
  const prepare: number = phases.time("prepare");
  const stroke: number = phases.time("strokeStart");
  const retract: number = phases.time("retract");
  const end: number = phases.end;
  // A caller can bind a different clock. Keep the clock reader for spans
  // that a continuous finite polynomial cannot express.
  if (
    !(0 <= prepare &&
      prepare <= stroke &&
      stroke <= retract &&
      retract <= end) ||
    stroke === Infinity ||
    (retract < end && (end === Infinity || end - retract < 1e-12))
  )
    return undefined;

  // The clock steps for windows shorter than 1e-12 seconds.
  const start: number = stroke - prepare < 1e-12 ? stroke : prepare;
  const rest: AutoMovieCoreMotionKeyCurve.IVectorKey["value"] = {
    x: 0,
    y: 0,
    z: 0,
  };
  const raised: AutoMovieCoreMotionKeyCurve.IVectorKey["value"] = {
    ...rest,
    x: GESTURE_JOINTS_ANGLES.chinLift * extent,
  };
  const angles: AutoMovieCoreMotionKeyCurve.IVectorKey[] = [];
  if (start < stroke) angles.push({ type: "stop", time: start, value: rest });
  angles.push({ type: "stop", time: stroke, value: raised });
  if (retract < end) {
    if (stroke < retract)
      angles.push({ type: "stop", time: retract, value: raised });
    angles.push({ type: "stop", time: end, value: rest });
  }
  return prepareHumanJointTrack({
    start,
    end,
    bone: "head",
    blend: "add",
    angles,
  });
}
