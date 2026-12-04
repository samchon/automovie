import type { IAutoMovieMotionClock } from "@automovie/interface";

/**
 * The duration and named events a correction can read from its clock.
 */
export type IClock = Pick<IAutoMovieMotionClock, "end" | "events">;
