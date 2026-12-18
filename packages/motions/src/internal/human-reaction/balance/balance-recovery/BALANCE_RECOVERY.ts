import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../../../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";

/** Stand until the disturbance and catch it. */
export const BALANCE_RECOVERY: ReturnType<
  typeof AutoMovieMotionCompiler.human<"wait" | "disturbed">
> = prepareBuiltinMotion<"wait" | "disturbed">(() =>
  AutoMovieMotionCompiler.human<"wait" | "disturbed">({
    type: "human",
    timing: { type: "input" },
    base: { type: "enteredStanding", props: {} },
    parts: [{ type: "input", operation: "answerForce", index: 0 }],
    policy: {
      decisive: "disturbed",
      interrupts: defineHumanCuts({
        rows: [
          {
            target: "any",
            window: { start: "disturbed", end: 1 },
            blend: "smooth",
            keep: ["grip"],
          },
        ],
      }),
    },
  }),
);
