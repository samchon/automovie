import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../../../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { KnockdownPhase } from "./KnockdownPhase";

/** Sit down, fall back and stay down. */
export const KNOCKDOWN: ReturnType<
  typeof AutoMovieMotionCompiler.human<KnockdownPhase, "stroke" | "relax">
> = prepareBuiltinMotion<KnockdownPhase, "stroke" | "relax">(() =>
  AutoMovieMotionCompiler.human<KnockdownPhase, "stroke" | "relax">({
    type: "human",
    timing: { type: "input" },
    base: {
      type: "lieDown",
      props: {
        start: "start",
        route: [
          { posture: "sit", time: "seated" },
          { posture: "supine", time: "down" },
        ],
      },
    },
    parts: [],
    policy: {
      physical: true,
      decisive: "seated",
      interrupts: {},
      accepts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  }),
);
