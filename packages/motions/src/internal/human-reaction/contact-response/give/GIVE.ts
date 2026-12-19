import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { ContactResponsePhase } from "../ContactResponsePhase";

/**
 * A give at a contact over the entered base, decided at `strokeStart`; any
 * action can cut in from the stroke and any reflex at any time.
 */
export const GIVE: ReturnType<typeof AutoMovieMotionCompiler.human<ContactResponsePhase>> =
  prepareBuiltinMotion<ContactResponsePhase>(() =>
    AutoMovieMotionCompiler.human<ContactResponsePhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [{ type: "inputs", index: 0 }],
      policy: {
        decisive: "strokeStart",
        interrupts: AutoMovieMotionHumanCut.table({
          rows: [
            { target: "any", window: "fromStroke", blend: "smooth" },
            { target: "stagger", window: "anytime", blend: "reflex" },
            { target: "knockdown", window: "anytime", blend: "reflex" },
          ],
        }),
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    }),
  );
