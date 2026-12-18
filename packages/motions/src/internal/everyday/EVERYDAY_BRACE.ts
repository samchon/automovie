import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Stand braced, free to leave at any time. */
export const EVERYDAY_BRACE: ReturnType<
  typeof AutoMovieMotionCompiler.human<"prepare" | "set">
> = prepareBuiltinMotion<"prepare" | "set">(() =>
  AutoMovieMotionCompiler.human<"prepare" | "set">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "brace", index: 0 },
    parts: [],
    policy: {
      interrupts: defineHumanCuts({
        rows: [
          { target: "any", window: "anytime" },
          { target: "stand", window: "anytime", blend: "deliberate" },
        ],
      }),
    },
  }),
);
