import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Look from any support or carrier, free to leave at any time. */
export const EVERYDAY_LOOK: ReturnType<
  typeof AutoMovieMotionCompiler.human<"react" | "turn" | "track">
> = prepareBuiltinMotion<"react" | "turn" | "track">(() =>
  AutoMovieMotionCompiler.human<"react" | "turn" | "track">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "lookAt", index: 0 }],
    policy: {
      overlay: true,
      interrupts: defineHumanCuts({
        rows: [
          { target: "any", window: "anytime" },
          { target: "walk", window: "anytime", blend: "deliberate" },
          { target: "run", window: "anytime", blend: "deliberate" },
        ],
      }),
    },
  }),
);
