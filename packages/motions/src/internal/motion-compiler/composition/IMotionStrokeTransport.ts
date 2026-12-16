import type { IAutoMovieMotionError } from "@automovie/interface";

import type { IMotionTracedTransport } from "./IMotionTracedTransport";

/** A failed approach has no withdrawal. A refused withdrawal retains the reached arm. */
export type IMotionStrokeTransport = {
  strokeStart: number;
  strokeEnd: number;
  approachWarnings: readonly IAutoMovieMotionError[];
} & (
  | { approach: Extract<ReturnType<IMotionTracedTransport["transport"]>, { success: false }> }
  | { withdrawal: ReturnType<IMotionTracedTransport["transport"]> }
);
