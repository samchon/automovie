import type {
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFlight,
} from "@automovie/interface";

/** The held shapes of a turning flight, clinical degrees. */
export const FLIGHT_SHAPES: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanFlight.Shape, "straight">,
    IAutoMovieMotionHumanExerciseKey.IShape
  >
> = {
  // AutoMovie 3ec4f299e48a755b639db52c3d71d0e1fcc77ba1,
  // exercise/internal/trampolineBounce.ts, SHAPES.
  tuck: { both: { hip: 110, knee: 120 } },
  pike: { both: { hip: 100, knee: 0 } },
  straddle: { both: { hip: 90, knee: 0, spread: 45 } },
  // AutoMovie eb9a001caed3a263b994c92a27c0cd49d8ac988f,
  // sport/internal/AutoMovieMotionHumanHighJump.ts, arched.
  arch: {
    trunk: { spine: [-25, 0, 0], chest: [-20, 0, 0], neck: -30 },
    both: { hip: -20, knee: 80, ankle: -20, shoulder: 10, raise: 15, elbow: 20 },
  },
};
