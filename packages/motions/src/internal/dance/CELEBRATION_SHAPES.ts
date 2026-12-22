import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

type Shape = IAutoMovieMotionHumanExerciseKey.IShape;

/** The shapes of a celebration. */
export const CELEBRATION_SHAPES = {
  /** Loaded for the next hop, the bent arms by the head. */
  loaded: { trunk: { pitch: 6 }, both: { hip: 38, knee: 62, ankle: 26, shoulder: 110, raise: 35, elbow: 95 } },

  /** Off the floor, the arms thrown up. */
  air: { trunk: { pitch: 0, neck: -12 }, both: { hip: 5, knee: 12, ankle: -30, shoulder: 150, raise: 35, elbow: 20 } },

  /** On one ball of the foot, the right knee drawn up. */
  turning: {
    trunk: { neck: -8 }, both: { shoulder: 150, raise: 45, elbow: 25 },
    left: { knee: 8, ankle: -20, toes: 20 }, right: { hip: 45, knee: 80, ankle: -15 },
  },
} as const satisfies Readonly<Record<string, Shape>>;
