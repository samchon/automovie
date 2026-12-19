import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanPostureHeadingAngles } from "../../body-kinematics/humanPostureHeadingAngles";
import { preparePoseKeys } from "./preparePoseKeys";

/**
 * Places the root rigidly along keys, keeping no plant: a body falling,
 * tipping or carried off its feet.
 *
 * Root motion composition follows `guillaumeblanc/ozz-animation` commit
 * `744eb9d99f606eda849acb0b1204f7a3dc20bca1`
 * (`src/animation/runtime/motion_blending_job.cc`, `MotionBlendingJob`).
 *
 * Each rigid key is a whole-body key holding the entry posture's joints, so
 * the keyed pose compiler places, times and fits it on the root channel only.
 */
export function preparePoseRoot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPose.IRoot<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  return preparePoseKeys(context, {
    phases: props.phases,
    frame: props.frame ?? "entry",
    channels: ["root"],
    keys: props.keys.map(
      (
        key: IAutoMovieMotionHumanPose.IRootKey<Instant>,
      ): IAutoMovieMotionHumanPose.IKey<Instant> => ({
        time: key.time,
        posture: {
          ...entry,
          ...humanPostureHeadingAngles(key.root.rotation),
          root: key.root.position,
          rotation: undefined,
          limbs: {},
        },
        ...(key.velocity === undefined ? {} : { velocity: key.velocity }),
        ...(key.after === undefined ? {} : { after: key.after }),
      }),
    ),
  });
}
