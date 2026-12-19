import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { KnockdownPhase } from "./KnockdownPhase";

/**
 * A physical fall backward onto the seat and the back on the lie-down base,
 * decided at `seated`; it accepts any reflex cut.
 */
export const KNOCKDOWN: ReturnType<
  typeof AutoMovieMotionCompiler.human<KnockdownPhase, "stroke" | "relax">
> = prepareBuiltinMotion<KnockdownPhase, "stroke" | "relax">(() =>
  AutoMovieMotionCompiler.human<KnockdownPhase, "stroke" | "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "lieDown", index: 0 },
    parts: [],
    policy: {
      physical: true,
      decisive: "seated",
      interrupts: {},
      accepts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  }),
);
