import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Shift the weight in the entered stance, leaving the upper body to overlays. */
export const EVERYDAY_SHIFT_STANDING_WEIGHT: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "transfer" | "shifted" | "release",
    "returned"
  >
> = prepareBuiltinMotion<"transfer" | "shifted" | "release", "returned">(() =>
  AutoMovieMotionCompiler.human<
    "transfer" | "shifted" | "release",
    "returned"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: { require: { base: "standing" } } },
    parts: [{ type: "input", operation: "trunkLean", index: 0 }],
    policy: {
      decisive: "shifted",
      yields: UPPER_BODY_YIELDS,
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: "shifted", end: 1 } }],
      }),
    },
  }),
);
