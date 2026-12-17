import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { ZERO_TUPLE } from "../reference-frames/ZERO_TUPLE";
import { exerciseKeyPosed } from "./exerciseKeyPosed";
import { exerciseKeyShown } from "./exerciseKeyShown";

/** Place unbraced exercise shapes over the entry root before fitting curves. */
export function prepareHumanExerciseKeys<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[],
): readonly IAutoMovieMotionHumanPose.IKey<Instant>[] {
  const { entry, body }: IAutoMovieMotionHumanActionContext = context;
  const entryJoints: IAutoMovieMotionHumanPosture["joints"] =
    exerciseKeyShown(entry.pose).joints;
  const fallback: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { posture } of keys)
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[])
      fallback[bone] ??=
        entryJoints[bone] ?? entry.posture.joints[bone] ?? ZERO_TUPLE;

  const stature: number = body.measure.stature;
  const { root, yaw }: IAutoMovieMotionHumanPosture = entry.posture;
  return keys.map(
    (
      { time, posture, stop }: IAutoMovieMotionHumanBase.ISupportKey<Instant>,
    ): IAutoMovieMotionHumanPose.IKey<Instant> => ({
      time,
      ...(stop === undefined ? {} : { stop }),
      posture: {
        ...exerciseKeyPosed(posture, yaw),
        root: { ...root, y: root.y + posture.lift * stature },
        joints: { ...fallback, ...posture.joints },
      },
    }),
  );
}
