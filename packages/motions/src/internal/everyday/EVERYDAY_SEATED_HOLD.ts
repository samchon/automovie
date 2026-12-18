import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Turn, look or tilt over the entered seat, then return. */
export const EVERYDAY_SEATED_HOLD: ReturnType<
  typeof AutoMovieMotionCompiler.human<"turn" | "settled" | "relax">
> = prepareBuiltinMotion<"turn" | "settled" | "relax">(() =>
  AutoMovieMotionCompiler.human<"turn" | "settled" | "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: { require: { base: "seated" } } },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "settled",
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "smooth" }],
      }),
    },
  }),
);
