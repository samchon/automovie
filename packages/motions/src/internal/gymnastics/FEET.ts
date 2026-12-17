import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/** The bearing feet, where the body stands and where the exit sets them. */
export const FEET: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
];
