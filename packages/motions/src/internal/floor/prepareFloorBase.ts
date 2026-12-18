import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Declares an action that one operation bears from entry to end. */
export function prepareFloorBase(
  operation: IAutoMovieMotionHumanOperand["type"],
): ReturnType<typeof prepareBuiltinMotion<string, string>> {
  return prepareBuiltinMotion<string, string>(() =>
    AutoMovieMotionCompiler.human<string, string>({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation, index: 0 },
      parts: [],
      policy: {},
    }));
}
