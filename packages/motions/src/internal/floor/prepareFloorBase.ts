import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Declares an action that one operation bears from entry to end. */
export function prepareFloorBase(
  operation: IAutoMovieMotionHumanOperand["type"],
): ReturnType<typeof AutoMovieMotionCompiler.human<string, string>> {
  return AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation, index: 0 },
    parts: [],
    policy: {},
  });
}
