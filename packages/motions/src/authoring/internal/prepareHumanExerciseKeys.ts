import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { ExerciseKey } from "../../exercise/internal/ExerciseKey";

/** Place unbraced exercise shapes over the entry root before fitting curves. */
export function prepareHumanExerciseKeys<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[],
): readonly IAutoMovieMotionHumanPose.IKey<Instant>[] {
  const { entry, body }: IAutoMovieMotionHumanActionContext = context;
  const entryJoints: IAutoMovieMotionHumanPosture["joints"] =
    ExerciseKey.shown(entry.pose).joints;
  const fallback: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const { posture } of keys)
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[])
      fallback[bone] ??= entryJoints[bone] ?? entry.posture.joints[bone] ?? ZERO;

  const stature: number = body.measure.stature;
  const { root, yaw }: IAutoMovieMotionHumanPosture = entry.posture;
  return keys.map(
    ({ time, posture, stop }: IAutoMovieMotionHumanBase.ISupportKey<Instant>): IAutoMovieMotionHumanPose.IKey<Instant> => ({
      time,
      ...(stop === undefined ? {} : { stop }),
      posture: {
        ...ExerciseKey.posed(posture, yaw),
        root: { ...root, y: root.y + posture.lift * stature },
        joints: { ...fallback, ...posture.joints },
      },
    }),
  );
}

const ZERO: readonly [number, number, number] = [0, 0, 0];
