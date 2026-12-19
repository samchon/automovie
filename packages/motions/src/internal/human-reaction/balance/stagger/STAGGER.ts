import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import { PUSH_INTERRUPTS } from "../PUSH_INTERRUPTS";
import type { StaggerPhase } from "./StaggerPhase";

/**
 * A physical stepping answer to a push from the entered standing base, decided
 * at `caught`; it accepts any reflex cut.
 */
export const STAGGER: ReturnType<typeof AutoMovieMotionCompiler.human<StaggerPhase>> =
  prepareBuiltinMotion<StaggerPhase>(() =>
    AutoMovieMotionCompiler.human<StaggerPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "enteredStanding", props: {} },
      parts: [{ type: "input", operation: "answerForce", index: 0 }],
      policy: {
        physical: true,
        decisive: "caught",
        interrupts: PUSH_INTERRUPTS,
        accepts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: "anytime", blend: "reflex" }],
        }),
      },
    }),
  );
