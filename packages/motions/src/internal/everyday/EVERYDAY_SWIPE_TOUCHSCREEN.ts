import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Swipe over the entered support, cut out of once the hand is back. */
export const EVERYDAY_SWIPE_TOUCHSCREEN: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "approach" | "touchIn" | "touchOut" | "withdrawn"
  >
> = prepareBuiltinMotion<"approach" | "touchIn" | "touchOut" | "withdrawn">(
  () =>
    AutoMovieMotionCompiler.human<
      "approach" | "touchIn" | "touchOut" | "withdrawn"
    >({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "traceSwipe", index: 0 }],
      policy: {
        decisive: "touchOut",
        interrupts: defineHumanCuts({
          rows: [{ target: "any", window: { start: "withdrawn", end: 1 } }],
        }),
      },
    }),
);
