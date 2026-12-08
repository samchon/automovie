import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { IPrepareHumanKeyedSupportPreferred as IPreferred } from "./IPrepareHumanKeyedSupportPreferred";

export function prepareHumanKeyedSupportPostureAt(
  preferred: IAutoMovieMotionHumanPosture,
  key: IPreferred["posture"],
  stature: number,
): IAutoMovieMotionHumanPosture {
  const { rotation: _rotation, ...entry }: IAutoMovieMotionHumanPosture = preferred;
  return {
    ...entry,
    root: { ...entry.root, y: entry.root.y + key.lift * stature },
    yaw: entry.yaw + key.yaw,
    pitch: key.pitch,
    roll: key.roll,
    joints: { ...entry.joints, ...key.joints },
  };
}
