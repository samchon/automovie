import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;

/** The shapes of a Charleston, authored for a kick of the right leg. */
export const CHARLESTON_SHAPES = {
  /** Both feet down, the knees soft and turned in. */
  home: {
    trunk: { pitch: 8 },
    both: { hip: 22, knee: 34, ankle: 14, turn: -14, elbow: 85, shoulder: 5, raise: 25 },
  },

  /** The right leg kicks ahead and the left arm swings with it. */
  ahead: {
    trunk: { pitch: -4, spine: [0, 0, 12] },
    left: { hip: 8, knee: 18, ankle: 10, turn: 14, shoulder: 60, elbow: 85, raise: 15 },
    right: { hip: 70, knee: 20, ankle: -30, shoulder: -35, elbow: 85, raise: 15 },
  },

  /** The left leg kicks behind with the trunk forward. */
  behind: {
    trunk: { pitch: 20, spine: [0, 0, -12] },
    left: { hip: -20, knee: 55, ankle: -35, shoulder: -35, elbow: 85, raise: 15 },
    right: { hip: 25, knee: 25, ankle: 12, turn: 14, shoulder: 60, elbow: 85, raise: 15 },
  },
} as const satisfies Readonly<Record<string, Shape>>;
