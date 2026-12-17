import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Take the baton's custody before the entered base, then trace the figure. */
export const CONDUCT: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0, at: "beforeBase" },
        { type: "input", operation: "traceAlong", index: 1, requires: [1] },
      ],
      policy: { family: "conduct" },
    }),
  );
