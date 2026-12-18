import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { OperatePhase } from "./OperatePhase";

/** One hand works a mechanism from the entered support and returns. */
export const OPERATE: ReturnType<
  typeof AutoMovieMotionCompiler.human<OperatePhase, "ready" | "strokeEnd" | "stroke">
> = prepareBuiltinMotion<OperatePhase, "ready" | "strokeEnd" | "stroke">(() =>
  AutoMovieMotionCompiler.human<OperatePhase, "ready" | "strokeEnd" | "stroke">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "strokeEnd",
      family: "operate",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "stand",
            window: { start: "relax", end: 1 },
            blend: "deliberate",
          },
          {
            target: "walk",
            window: { start: "relax", end: 1 },
            blend: "deliberate",
          },
        ],
      }),
    },
  }),
);
