import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Walk a route with the hands on a load, which they keep after the walk. */
export const LOADED_WALK: ReturnType<
  typeof AutoMovieMotionCompiler.human<"lift" | "held">
> = prepareBuiltinMotion<"lift" | "held">(() =>
  AutoMovieMotionCompiler.human<"lift" | "held">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "travel", index: 0 },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: {
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "stand",
            window: { start: "lastFootfall", end: 1 },
            blend: 0.3,
          },
          {
            target: "putDown",
            window: { start: "lastFootfall", end: 1 },
            blend: 0.3,
          },
          {
            target: "handOver",
            window: { start: "lastFootfall", end: 1 },
            blend: 0.3,
          },
        ],
      }),
    },
  }),
);
