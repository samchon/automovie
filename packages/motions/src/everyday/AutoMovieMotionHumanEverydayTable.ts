import type {
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanRegistration,
  IAutoMovieMotionHumanShiftStandingWeight,
  IAutoMovieMotionHumanStand,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/**
 * The everyday templates' rows: each template and what the grammar reads of
 * it before it prepares.
 */
export const AutoMovieMotionHumanEverydayTable: {
  headTilt: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanHeadTilt>;
  look: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanLook.IParams>;
  shiftStandingWeight: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanShiftStandingWeight>;
  stand: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanStand.IParams>;
  crouch: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanCrouch.IParams>;
} = {
  crouch: {
    template: AutoMovieMotionHumanEveryday.crouch,
    descriptor: {
      name: "crouch",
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
      balance: {
        by: "trunk",
        from: { event: "lowest" },
        to: { event: "ascend" },
      },
    },
  },
  stand: {
    template: AutoMovieMotionHumanEveryday.stand,
    descriptor: {
      name: "stand",
      // Every action can cut into the stand at any point in its duration.
      interrupts: {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
      // Parts a simultaneous action can move while the stance holds.
      yields: [
        "head",
        "leftHand",
        "rightHand",
        "leftArm",
        "rightArm",
        "trunkTurn",
      ],
    },
  },
  headTilt: {
    template: AutoMovieMotionHumanEveryday.headTilt,
    descriptor: {
      name: "headTilt",
      overlay: true,
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "smooth" }],
      }),
      accepts: AutoMovieMotionHumanCut.table({
        rows: [{ target: "any", window: "anytime", blend: "smooth" }],
      }),
    },
  },
  look: {
    template: AutoMovieMotionHumanEveryday.look,
    descriptor: {
      name: "look",
      // A look holds no contact beyond the stand, so it can be cut anywhere.
      interrupts: {
        stand: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
        walk: [
          {
            window: { start: 0, end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        look: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
      // Over a carrier a look claims the head, and the trunk when the shift
      // recruits it.
      overlay: true,
    },
  },
  shiftStandingWeight: {
    template: AutoMovieMotionHumanEveryday.shiftStandingWeight,
    descriptor: {
      name: "shiftStandingWeight",
      interrupts: {
        any: [
          {
            window: { start: "shifted", end: 1 },
            kind: "inertialize",
            entry: 0,
          },
        ],
      },
      // The planted legs carry the shift, leaving the arms, hands and head to
      // overlays.
      yields: [
        "head",
        "leftHand",
        "rightHand",
        "leftArm",
        "rightArm",
        "trunkTurn",
      ],
    },
  },
};
