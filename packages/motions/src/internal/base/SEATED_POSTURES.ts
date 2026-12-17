import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

/** How the trunk rests on a seat, in degrees (provisional). */
export const SEATED_POSTURES: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanBase.ISitDown["back"]>,
    IAutoMovieMotionHumanExerciseKey.IKey
  >
> = {
  upright: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} },
  lean: { pitch: -12, roll: 0, yaw: 0, lift: 0, joints: {} },
  slump: {
    pitch: -10,
    roll: 0,
    yaw: 0,
    lift: 0,
    joints: { spine: [8, 0, 0], chest: [12, 0, 0] },
  },
};
