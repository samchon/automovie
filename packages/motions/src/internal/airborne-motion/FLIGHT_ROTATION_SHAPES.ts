import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";

// AutoMovie 3ec4f299e48a755b639db52c3d71d0e1fcc77ba1,
// exercise/internal/trampolineBounce.ts, SHAPES, clinical degrees.
export const FLIGHT_ROTATION_SHAPES: Readonly<
  Record<"tuck" | "pike" | "straddle", IAutoMovieMotionHumanExerciseKey.ILimb>
> = {
  tuck: { hip: 110, knee: 120 },
  pike: { hip: 100, knee: 0 },
  straddle: { hip: 90, knee: 0, spread: 45 },
};
