import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Bear on a wall, counter or rail, then stand again. */
export const EVERYDAY_LEAN_ON: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "contact" | "release">
> = prepareBuiltinMotion<"approach" | "contact" | "release">(() =>
  AutoMovieMotionCompiler.human<"approach" | "contact" | "release">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "support", index: 0 },
    parts: [],
    policy: {
      decisive: "contact",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "stand",
            window: { start: 1, end: 1 },
            keep: ["stanceFoot"],
            blend: "deliberate",
          },
        ],
      }),
    },
  }),
);
