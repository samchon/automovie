import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { CROUCH_BALANCE } from "./CROUCH_BALANCE";

/**
 * Stand, lower the crouch, keep its balance over the stance and the crouch,
 * then bear both palms on the thighs over the lowered body. Operands are the
 * stance, the crouch, the kept balance, then the left and right palms.
 */
export const prepareCrouchHold: ReturnType<
  typeof AutoMovieMotionCompiler.human<"descend" | "lowest" | "ascend">
> = prepareBuiltinMotion<"descend" | "lowest" | "ascend">(() =>
  AutoMovieMotionCompiler.human<"descend" | "lowest" | "ascend">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "input", operation: "stand", index: 0 },
    onBaseFailure: { events: "none" },
    stages: [
      { operation: "trunkCrouch", index: 1 },
      { operation: "balanceKeep", index: 2, over: [0, 1], extend: [0, 1, 2] },
    ],
    // Each prerequisite reports its warnings where it is published.
    stageWarnings: "publication",
    parts: [
      { type: "slot", slot: 1 },
      { type: "slot", slot: 2 },
      { type: "input", operation: "bearingBear", index: 3 },
      { type: "input", operation: "bearingBear", index: 4 },
    ],
    policy: {
      decisive: "lowest",
      // A crouch stands up at any time, and kneels or handles a low thing
      // from its lowest pose.
      interrupts: {
        stand: [
          {
            window: { start: 0, end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        crouch: [
          {
            window: { start: "ascend", end: 1 },
            kind: "inertialize",
            entry: 0,
          },
        ],
        kneel: [
          {
            window: { start: "lowest", end: "ascend" },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        pickUp: [
          {
            window: { start: "lowest", end: "ascend" },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        putDown: [
          {
            window: { start: "lowest", end: "ascend" },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
      },
      // The feet carry the body, leaving the resting arms and head to
      // overlays.
      yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
      // The trunk's inclination peaks near the deepest posture (Kasahara et
      // al. 2024), so a balance turns the trunk while the low pose holds.
      balance: CROUCH_BALANCE,
    },
  }),
);
