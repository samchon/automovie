import type {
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
} = {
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
