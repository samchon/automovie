import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PlayPhase } from "./PlayPhase";

/** The hands play a score, with the instrument's body support and the pedal foot. */
export const PLAY_ACTION: ReturnType<
  typeof AutoMovieMotionCompiler.human<PlayPhase>
> = prepareBuiltinMotion<PlayPhase>(() =>
  AutoMovieMotionCompiler.human<PlayPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "press1",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "any",
            window: { start: "recover", end: 1 },
            blend: "smooth",
          },
        ],
      }),
    },
  }),
);
