import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../../../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import { PUSH_INTERRUPTS } from "../PUSH_INTERRUPTS";
import type { StaggerPhase } from "./StaggerPhase";

/** Step out of a push and come upright over the feet. */
export const STAGGER: ReturnType<
  typeof AutoMovieMotionCompiler.human<StaggerPhase>
> = prepareBuiltinMotion<StaggerPhase>(() =>
  AutoMovieMotionCompiler.human<StaggerPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "enteredStanding", props: {} },
    parts: [{ type: "input", operation: "answerForce", index: 0 }],
    policy: {
      physical: true,
      decisive: "caught",
      interrupts: PUSH_INTERRUPTS,
      accepts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  }),
);
