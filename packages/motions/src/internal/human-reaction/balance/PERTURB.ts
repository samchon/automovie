import { AutoMovieMotionCompiler } from "../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import { PUSH_INTERRUPTS } from "./PUSH_INTERRUPTS";

/** A physical answer to the forces on the entered body, accepting any reflex cut. */
export const PERTURB: ReturnType<typeof AutoMovieMotionCompiler.human<"answer">> =
  prepareBuiltinMotion<"answer">(() =>
    AutoMovieMotionCompiler.human<"answer">({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "answerForce", index: 0 }],
      policy: {
        physical: true,
        interrupts: PUSH_INTERRUPTS,
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    }),
  );
