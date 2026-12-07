import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IPrepareProjectedHumanFrameRow as IRow } from "./IPrepareProjectedHumanFrameRow";

export function prepareProjectedHumanFrameProject(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  { bone, settled }: IRow,
): IAutoMovieJointPose {
  const angles: IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone] =
    posture.joints[bone];
  const flexion: number = angles?.[0] ?? 0;
  const abduction: number = angles?.[1] ?? 0;
  const twist: number = angles?.[2] ?? 0;
  // With no posture goals, layers or carry, the ordinary final plant is its
  // plain per-joint clamp followed by the clinical zero defaults of the pose.
  if (settled) return { bone, flexion, abduction, twist };
  const clamped: IAutoMovieJointPose = body.projection.joints.values(
    bone,
    flexion,
    abduction,
    twist,
  );
  return {
    bone,
    flexion: clamped.flexion ?? 0,
    abduction: clamped.abduction ?? 0,
    twist: clamped.twist ?? 0,
  };
}
