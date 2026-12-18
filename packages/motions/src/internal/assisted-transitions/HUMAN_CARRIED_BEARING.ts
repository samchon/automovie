import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CarriedPhase } from "./CarriedPhase";

/** Hold a person over whatever the bearer does, such as a walk. */
export const HUMAN_CARRIED_BEARING: ReturnType<
  typeof AutoMovieMotionCompiler.human<CarriedPhase>
> = prepareBuiltinMotion<CarriedPhase>(() =>
  AutoMovieMotionCompiler.human<CarriedPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: {
      overlay: true,
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: 0, end: 1 } }],
      }),
    },
  }),
);
