import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Point over the entered support. The reach publishes `point` and `relax`. */
export const EVERYDAY_POINT_AT: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "point">
> = AutoMovieMotionCompiler.human<"approach" | "point">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "reachPoint", index: 0 }],
    policy: {
      decisive: "point",
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: "relax", end: 1 } }],
      }),
    },
  });
