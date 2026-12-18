import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../../../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { ContactResponsePhase } from "../ContactResponsePhase";

/** Give way with the head or the trunk over the entered stance and come back. */
export const GIVE: ReturnType<
  typeof AutoMovieMotionCompiler.human<ContactResponsePhase>
> = prepareBuiltinMotion<ContactResponsePhase>(() =>
  AutoMovieMotionCompiler.human<ContactResponsePhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "strokeStart",
      interrupts: defineHumanCuts({
        rows: [
          { target: "any", window: "fromStroke", blend: "smooth" },
          { target: "stagger", window: "anytime", blend: "reflex" },
          { target: "knockdown", window: "anytime", blend: "reflex" },
        ],
      }),
      accepts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  }),
);
