import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Prepare one or two independent hand sequences on an occurrence's named clock. */
export function compileEnteredHandSequences(
  family: string,
  hands: 1 | 2,
): ReturnType<typeof AutoMovieMotionCompiler.human<string>> {
  return prepareBuiltinMotion<string>(() => AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "handSequence", index: 0 },
      ...(hands === 2 ? [{ type: "input", operation: "handSequence", index: 1 } as const] : []),
    ],
    policy: { family },
  }));
}
