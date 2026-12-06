import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/**
 * A part a stance bears on: a support part, or the leading foot or trailing
 * knee of a half kneel.
 */
export type Bearing = IAutoMovieMotionHumanSupport.Part | "lead" | "trail";
