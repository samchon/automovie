import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Nominal shape of a pose at an explicit world root.
 */
export function prepareKey(
  entry: IAutoMovieMotionHumanPosture,
): (
  target: IAutoMovieMotionHumanExerciseKey.IKey,
  root?: IAutoMovieVector3,
) => IAutoMovieMotionHumanPosture {
  return (
    target: IAutoMovieMotionHumanExerciseKey.IKey,
    root: IAutoMovieVector3 = entry.root,
  ): IAutoMovieMotionHumanPosture => ({
    ...entry,
    root,
    yaw: entry.yaw + target.yaw,
    pitch: target.pitch,
    roll: target.roll,
    joints: target.joints,
    limbs: {},
    rotation: undefined,
  });
}
