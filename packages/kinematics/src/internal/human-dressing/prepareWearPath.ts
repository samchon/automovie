import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IFrameKey } from "../human-custody/IFrameKey";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { motionFailure } from "../motion/motionFailure";

export function prepareWearPath(
  keys: IFrameKey[],
  time: number,
  landing: Frame,
  direction: Vector,
  setback: number,
): IAutoMovieResult<(second: number) => Frame, IAutoMovieCompilerFinding, null> {
  if (setback > 0) {
    const before: IFrameKey = keys[keys.length - 1]!;
    const position: Vector = V.subtract(landing.position, V.scale(direction, setback));
    // Klampt 371bb984 Python/klampt/model/trajectory.py:2034-2044.
    // Divide the remaining approach time by the two translation lengths.
    const distance: number = V.distance(before.pose.position, position);
    if (distance > 0) {
      const arrival: number = before.time + (time - before.time) * (distance / (distance + setback));
      keys.push({ time: arrival, pose: { position, rotation: landing.rotation } });
    } else if (distance !== 0 || Q.angle(before.pose.rotation, landing.rotation) !== 0)
      return motionFailure("motion.dressing", "timing", time, "time to align before insertion",
        "The previous key is at the approach point with a different attitude.");
  }
  keys.push({ time, pose: landing });
  const read = prepareRigidPath(keys);
  return read ? { success: true, value: read } : motionFailure("motion.dressing", "timing", time,
    "strictly ordered grip, stage, approach and seating times", "The placement path has a collapsed or reversed span.");
}
