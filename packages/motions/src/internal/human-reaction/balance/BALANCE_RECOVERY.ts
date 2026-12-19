import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/**
 * A standing body answers an authored disturbance with its capture steps,
 * decided at `disturbed`; any action can cut in from there keeping the grips.
 */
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
      interrupts: AutoMovieMotionHumanCut.table({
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
