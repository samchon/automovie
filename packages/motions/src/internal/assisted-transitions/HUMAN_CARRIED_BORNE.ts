import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CarriedPhase } from "./CarriedPhase";

/** Rest on a bearer, leaving the head free. */
export const HUMAN_CARRIED_BORNE: ReturnType<
  typeof AutoMovieMotionCompiler.human<CarriedPhase>
> = prepareBuiltinMotion<CarriedPhase>(() =>
  AutoMovieMotionCompiler.human<CarriedPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: {
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: 0, end: 1 }, blend: "quick" }],
      }),
      yields: ["head"],
    },
  }),
);
