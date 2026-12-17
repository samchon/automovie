import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Fit the native beam operand as the base, then any carried pole over the support. */
export function compileBalanceWalk(
  operation: "footwork" | "support",
): ReturnType<typeof AutoMovieMotionCompiler.human<string>> {
  return prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "supported", index: 0 },
        base: { type: "input", operation, index: 0 },
        parts: [],
        each: { index: 0, operations: ["custodyCarry"] },
        policy: {},
      }),
  );
}
