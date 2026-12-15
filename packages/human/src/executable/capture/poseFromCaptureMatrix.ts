import type { IAutoMoviePose } from "@automovie/interface";

import { HUMAN_CAPTURE_POSE_MATRIX } from "./HUMAN_CAPTURE_POSE_MATRIX";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";

/** Build an {@link IAutoMoviePose} for one entry in {@link HUMAN_CAPTURE_POSE_MATRIX}. */
export function poseFromCaptureMatrix(
  skeletonId: string,
  index: number,
): IAutoMoviePose {
  const clamped: number = Math.max(
    0,
    Math.min(HUMAN_CAPTURE_POSE_MATRIX.length - 1, Math.round(index)),
  );
  const entry: IHumanCapturePoseEntry = HUMAN_CAPTURE_POSE_MATRIX[clamped]!;
  return {
    skeleton: skeletonId,
    root: null,
    joints: entry.joints.map((joint) => ({ ...joint })),
  };
}
