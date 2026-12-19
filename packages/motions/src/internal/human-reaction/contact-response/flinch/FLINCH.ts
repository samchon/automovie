import { AutoMovieMotionCompiler } from "../../../../compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { ContactResponsePhase } from "../ContactResponsePhase";

/**
 * A flinch: the trunk leans and the neck ducks over the entered base while the
 * free hands cover, decided at `stroke`.
 */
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
      interrupts: AutoMovieMotionHumanCut.table({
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
      accepts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "reflex" }],
      }),
    },
  }),
);
