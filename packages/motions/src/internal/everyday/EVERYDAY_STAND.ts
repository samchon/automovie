import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Stand quietly, free to leave at any time, the upper body open to overlays. */
export const EVERYDAY_STAND: ReturnType<
  typeof AutoMovieMotionCompiler.human<"settling" | "settled">
> = prepareBuiltinMotion<"settling" | "settled">(() =>
  AutoMovieMotionCompiler.human<"settling" | "settled">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "stand", index: 0 },
    parts: [],
    policy: {
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime" }],
      }),
      yields: UPPER_BODY_YIELDS,
    },
  }),
);
