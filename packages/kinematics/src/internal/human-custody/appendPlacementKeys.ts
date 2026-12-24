import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IFrameKey } from "./IFrameKey";

export function appendPlacementKeys(
  producer: string,
  keys: IFrameKey[],
  time: number,
  landing: Frame,
  direction: Vector,
  setback: number,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  if (setback > 0) {
    const before: IFrameKey = keys[keys.length - 1]!;
    const position: Vector = V.subtract(
      landing.position,
      V.scale(direction, setback),
    );
    // Klampt 371bb984 Python/klampt/model/trajectory.py:2034-2044.
    // Divide the remaining approach time by the two translation lengths.
    const distance: number = V.distance(before.pose.position, position);
    if (distance > 1e-9) {
      const arrival: number = before.time +
        (time -
        before.time) * (distance /
        (distance +
        setback));
      keys.push({
        time: arrival,
        pose: { position, rotation: landing.rotation },
      });
    } else if (
      distance <= 1e-9 &&
      Q.angle(before.pose.rotation, landing.rotation) <= 1e-9
    ) {
      // Previous key already aligns with the approach point.
    } else return motionFailure(producer, "timing", time, "time to align before insertion",
      "The previous key is at the approach point with a different attitude.");
  }
  keys.push({ time, pose: landing });
  return { success: true, value: null };
}
