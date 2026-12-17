import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../../../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import { PUSH_INTERRUPTS } from "../PUSH_INTERRUPTS";

/** Answer the forces on the entered body for as long as the answer takes. */
export const PERTURB: ReturnType<
  typeof AutoMovieMotionCompiler.human<"answer">
> = prepareBuiltinMotion<"answer">(() =>
  AutoMovieMotionCompiler.human<"answer">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "answerForce", index: 0 }],
    policy: {
      physical: true,
      interrupts: PUSH_INTERRUPTS,
      accepts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  }),
);
