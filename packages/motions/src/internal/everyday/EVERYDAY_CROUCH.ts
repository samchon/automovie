import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Stand, crouch, hold and rise.
 *
 * A crouch stands up at any time, and kneels or handles a low thing from its
 * lowest pose. The feet carry the body, leaving the arms and the head to
 * overlays.
 */
export const EVERYDAY_CROUCH: ReturnType<
  typeof AutoMovieMotionCompiler.human<"descend" | "lowest" | "ascend">
> = prepareBuiltinMotion<"descend" | "lowest" | "ascend">(() =>
  AutoMovieMotionCompiler.human<"descend" | "lowest" | "ascend">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "stand", index: 0 },
    // The palms bear on the knees where the crouch beneath them put the knees.
    parts: [{ type: "inputs", index: 0, chained: true }],
    policy: {
      decisive: "lowest",
      interrupts: defineHumanCuts({
        rows: [
          { target: "stand", window: "anytime", blend: "deliberate" },
          { target: "crouch", window: { start: "ascend", end: 1 } },
          {
            target: "kneel",
            window: { start: "lowest", end: "ascend" },
            blend: "deliberate",
          },
          {
            target: "pickUp",
            window: { start: "lowest", end: "ascend" },
            blend: "deliberate",
          },
          {
            target: "putDown",
            window: { start: "lowest", end: "ascend" },
            blend: "deliberate",
          },
        ],
      }),
      yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
    },
  }),
);
