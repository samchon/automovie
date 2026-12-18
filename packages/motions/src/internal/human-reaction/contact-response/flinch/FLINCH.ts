import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../../../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { ContactResponsePhase } from "../ContactResponsePhase";

/** Shrink from a threat behind the free hands and come back. */
export const FLINCH: ReturnType<
  typeof AutoMovieMotionCompiler.human<ContactResponsePhase>
> = prepareBuiltinMotion<ContactResponsePhase>(() =>
  AutoMovieMotionCompiler.human<ContactResponsePhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "trunkLean", index: 0 },
      { type: "input", operation: "add", index: 1 },
      { type: "inputs", index: 0 },
    ],
    policy: {
      decisive: "stroke",
      interrupts: defineHumanCuts({
        rows: [
          { target: "guard", window: "fromStroke", blend: "smooth" },
          { target: "defend", window: "fromStroke", blend: "quick" },
          {
            target: "any",
            window: "fromStroke",
            blend: "smooth",
            keep: ["grip"],
          },
          { target: "stagger", window: "anytime", blend: "reflex" },
          { target: "knockdown", window: "anytime", blend: "reflex" },
          { target: "borne", window: "anytime", blend: "reflex" },
        ],
      }),
      accepts: defineHumanCuts({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  }),
);
