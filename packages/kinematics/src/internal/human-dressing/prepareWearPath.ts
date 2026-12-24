import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IFrameKey } from "../human-custody/IFrameKey";
import { appendPlacementKeys } from "../human-custody/appendPlacementKeys";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { motionFailure } from "../motion/motionFailure";

export function prepareWearPath(
  keys: IFrameKey[],
  time: number,
  landing: Frame,
  direction: Vector,
  setback: number,
): IAutoMovieResult<(second: number) => Frame, IAutoMovieCompilerFinding, null> {
  const path = appendPlacementKeys(
    "motion.dressing",
    keys,
    time,
    landing,
    direction,
    setback,
  );
  if (!path.success) return path;
  const read = prepareRigidPath(keys);
  return read
    ? { success: true, value: read }
    : motionFailure(
        "motion.dressing",
        "timing",
        time,
        "strictly ordered grip, stage, approach and seating times",
        "The placement path has a collapsed or reversed span.",
      );
}
